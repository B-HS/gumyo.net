import { z } from 'zod'
import { GRANTED_ROLES, type MemoAccess, type MemoRole, type ReceivedInvite } from '@entities/memo/access/access.schema'
import type { MemoPage } from '@entities/memo/page/page.schema'
import type { MemoOperation } from '@entities/memo/sync/operation.type'
import { createDataResponse, createErrorResponse } from '@tests/support/stub-hub'

/** What somebody else has let the user see. */
export type FakeReceived = { spaceId: string; owner: MemoAccess['owner']; roles: Readonly<Record<string, MemoRole>>; pages: readonly MemoPage[] }

type FakeMemoAccessOptions = {
    received: readonly FakeReceived[]
    access: Readonly<Record<string, MemoAccess>>
    invites: readonly ReceivedInvite[]
    /** What the links lead to. */
    links: Readonly<Record<string, FakeReceived>>
}

const NO_CONTENT = 204
const INVITED_AT = '2026-12-30T00:00:00.000Z'
const roleSchema = z.object({ role: z.enum(['none', ...GRANTED_ROLES]).nullable() })
const inviteSchema = z.object({ email: z.string().optional(), role: z.enum(GRANTED_ROLES) })
const inheritanceSchema = z.object({ inherits: z.boolean() })
const acceptanceSchema = z.object({ token: z.string().optional(), id: z.string().optional() })

/** Plays how the hub shares pages. */
export const createFakeMemoAccess = ({ received: firstReceived, access: firstAccess, invites: firstInvites, links }: FakeMemoAccessOptions) => {
    const state: { received: readonly FakeReceived[]; leftSpaceIds: string[]; invites: readonly ReceivedInvite[]; toldSpaceIds: Set<string> } = {
        received: firstReceived,
        leftSpaceIds: [],
        invites: firstInvites,
        toldSpaceIds: new Set(),
    }
    const access = new Map(Object.entries(firstAccess))
    const requests: { pageId: string; body: unknown }[] = []
    const done = () => new Response(null, { status: NO_CONTENT })

    const findAccess = (pageId: string) => {
        const found = access.get(pageId)
        if (found !== undefined) return found
        const owner = { id: 'user-1', name: '김하늘', image: null }
        return { role: 'owner', owner, inherits: true, members: [], invites: [], requests: [] } satisfies MemoAccess
    }

    const save = (pageId: string, changed: MemoAccess) => {
        access.set(pageId, changed)
        return createDataResponse(changed)
    }

    const answerMember = (pageId: string, userId: string, method: string, body: unknown) => {
        const found = findAccess(pageId)
        if (method === 'DELETE') {
            state.received = state.received.filter(({ spaceId, pages }) => {
                const isLeft = pages.some(({ id }) => id === pageId)
                if (isLeft) state.leftSpaceIds.push(spaceId)
                return !isLeft
            })
            save(pageId, { ...found, members: found.members.filter(({ id }) => id !== userId) })
            return done()
        }
        const { role } = roleSchema.parse(body)
        return save(pageId, {
            ...found,
            members: found.members.map((member) => (member.id === userId ? { ...member, role: role ?? 'none' } : member)),
        })
    }

    /** Puts a new page into the space that its folder is in. Returns whether it was one of somebody else. */
    const takeCreated = (operation: MemoOperation) => {
        if (operation.type !== 'page.create') return false
        const { page } = operation
        const place = state.received.find(({ pages }) => pages.some(({ id }) => id === page.parentId))
        const parent = place?.pages.find(({ id }) => id === page.parentId)
        if (place === undefined || parent === undefined) return false
        const created: MemoPage = { ...parent, id: page.id, kind: page.kind, parentId: parent.id, title: page.title }
        const roles = { ...place.roles, [page.id]: place.roles[parent.id] ?? 'viewer' }
        state.received = state.received.map((space) => (space === place ? { ...space, roles, pages: [...space.pages, created] } : space))
        state.toldSpaceIds.delete(place.spaceId)
        return true
    }

    return {
        access,
        requests,
        takeCreated,
        listInvites: () => state.invites,
        /** Everything of a space comes once, and nothing afterwards. */
        listChanges: (isFirst: boolean) => {
            if (isFirst) state.toldSpaceIds.clear()
            const fresh = state.received.filter(({ spaceId }) => !state.toldSpaceIds.has(spaceId))
            fresh.forEach(({ spaceId }) => state.toldSpaceIds.add(spaceId))
            return {
                received: fresh.map((space) => ({ ...space, isReset: true, values: {}, sources: [], views: [], removed: [] })),
                leftSpaceIds: state.leftSpaceIds,
            }
        },
        /** Answers below `/api/memo/pages/<id>/`, or `null` for what is about something else. */
        answerPage: (pageId: string, part: string, method: string, body: unknown) => {
            const found = findAccess(pageId)
            if (part === 'access') return createDataResponse(found)
            if (part.startsWith('access/')) return answerMember(pageId, part.slice('access/'.length), method, body)
            if (part === 'inheritance') return save(pageId, { ...found, ...inheritanceSchema.parse(body) })
            if (part === 'access-requests') {
                requests.push({ pageId, body })
                return done()
            }
            if (part !== 'invites') return null
            const { email = null, role } = inviteSchema.parse(body)
            const invite = { id: `invite-${found.invites.length + 1}`, email, role, expiresAt: INVITED_AT, createdAt: INVITED_AT }
            save(pageId, { ...found, invites: [...found.invites, invite] })
            return createDataResponse({ ...invite, token: `token of ${invite.id}` })
        },
        answerInvites: (rest: string, method: string, body: unknown) => {
            if (rest === '') return createDataResponse(state.invites)
            if (method === 'DELETE') {
                const id = rest.slice(1)
                state.invites = state.invites.filter((invite) => invite.id !== id)
                access.forEach((found, pageId) => save(pageId, { ...found, invites: found.invites.filter((invite) => invite.id !== id) }))
                return done()
            }
            const { token, id } = acceptanceSchema.parse(body)
            const space = links[token ?? id ?? '']
            const page = space?.pages[0]
            if (space === undefined || page === undefined) return createErrorResponse(404, 'MEMO_INVITE_NOT_FOUND', rest)
            state.received = [...state.received, space]
            state.invites = state.invites.filter((invite) => invite.id !== id)
            return createDataResponse({ pageId: page.id, role: space.roles[page.id] ?? 'viewer' })
        },
        answerRequest: (requestId: string, body: unknown) => {
            const { role } = roleSchema.parse(body)
            access.forEach((found, pageId) => {
                const request = found.requests.find(({ id }) => id === requestId)
                if (request === undefined) return
                const member = { ...request.person, email: request.email, pageId, pageTitle: null, isInherited: false }
                save(pageId, {
                    ...found,
                    requests: found.requests.filter((other) => other !== request),
                    members: role === null ? found.members : [...found.members, { ...member, role }],
                })
            })
            return done()
        },
    }
}
