import { z } from 'zod'
import { acceptedInviteSchema, type GrantedRole, memoAccessSchema, newInviteSchema, receivedInviteSchema } from '@entities/memo/access/access.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'

const accessSchema = createApiDataSchema(memoAccessSchema)
const nothingSchema = createApiDataSchema(z.unknown())

const createPageUrl = (pageId: string, rest: string) => createHubUrl(`/api/memo/pages/${encodeURIComponent(pageId)}/${rest}`)
const createMemberUrl = (pageId: string, userId: string) => createPageUrl(pageId, `access/${encodeURIComponent(userId)}`)
const createInviteUrl = (rest: string) => createHubUrl(`/api/memo/invites${rest}`)

export const accessApi = {
    read: (pageId: string, signal?: AbortSignal) => clientFetch(createPageUrl(pageId, 'access'), accessSchema, { signal }),
    /** `none` keeps somebody from the page who may see what is above it. */
    changeRole: (pageId: string, userId: string, role: GrantedRole | 'none') =>
        clientFetch(createMemberUrl(pageId, userId), accessSchema, { method: 'PUT', body: { role } }),
    /** Everybody may do this to themselves. */
    removeMember: (pageId: string, userId: string) => clientFetch(createMemberUrl(pageId, userId), nothingSchema, { method: 'DELETE' }),
    setInheritance: (pageId: string, inherits: boolean) =>
        clientFetch(createPageUrl(pageId, 'inheritance'), accessSchema, { method: 'PUT', body: { inherits } }),
    /** Without `email` it is for everybody who gets the link. */
    invite: (pageId: string, invite: { email?: string; role: GrantedRole }) =>
        clientFetch(createPageUrl(pageId, 'invites'), createApiDataSchema(newInviteSchema), { method: 'POST', body: invite }),
    /** Takes an invite back, or refuses one that the user got. */
    removeInvite: (inviteId: string) => clientFetch(createInviteUrl(`/${encodeURIComponent(inviteId)}`), nothingSchema, { method: 'DELETE' }),
    listReceived: (signal?: AbortSignal) => clientFetch(createInviteUrl(''), createApiDataSchema(z.array(receivedInviteSchema)), { signal }),
    accept: (invite: { token: string } | { id: string }) =>
        clientFetch(createInviteUrl('/accept'), createApiDataSchema(acceptedInviteSchema), { method: 'POST', body: invite }),
    /** The hub says the same when there is no such page. */
    requestAccess: (pageId: string, request: { role: GrantedRole; message?: string }) =>
        clientFetch(createPageUrl(pageId, 'access-requests'), nothingSchema, { method: 'POST', body: request }),
    /** `null` refuses it, and nobody is told. */
    answerRequest: (requestId: string, role: GrantedRole | null) =>
        clientFetch(createHubUrl(`/api/memo/access-requests/${encodeURIComponent(requestId)}`), nothingSchema, { method: 'POST', body: { role } }),
}
