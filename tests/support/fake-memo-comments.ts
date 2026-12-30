import { z } from 'zod'
import type { MemoPerson } from '@entities/memo/access/access.schema'
import type { MemoThread } from '@entities/memo/comment/comment.schema'
import { createDataResponse, createErrorResponse } from '@tests/support/stub-hub'

const NO_CONTENT = 204
const SAID_AT = '2026-12-30T01:00:00.000Z'
const GONE = 'MEMO_COMMENT_NOT_FOUND'

const newThreadSchema = z.strictObject({
    id: z.string(),
    blockId: z.string().optional(),
    propertyId: z.string().optional(),
    anchor: z.object({ quote: z.string(), start: z.string().optional(), end: z.string().optional() }).optional(),
    suggestion: z
        .discriminatedUnion('type', [
            z.strictObject({ type: z.literal('edit'), text: z.string() }),
            z.strictObject({ type: z.literal('insert'), markdown: z.string(), position: z.strictObject({ after: z.string() }) }),
            z.strictObject({ type: z.literal('delete') }),
        ])
        .optional(),
    comment: z.object({ text: z.string().min(1) }).optional(),
})
const replySchema = z.object({ id: z.string(), text: z.string().min(1) })
const textSchema = z.object({ text: z.string().min(1) })
const changeSchema = z.object({ isResolved: z.boolean().optional(), outcome: z.enum(['accepted', 'rejected']).optional() })

const createComment = (author: MemoPerson, id: string, text: string): MemoThread['comments'][number] => ({
    id,
    author,
    text,
    reactions: [],
    editedAt: null,
    createdAt: SAID_AT,
})

/** Makes a conversation as the hub writes it. */
export const createMemoThread = ({
    author = null,
    text,
    ...thread
}: Partial<MemoThread> & Pick<MemoThread, 'id' | 'pageId'> & { text?: string }): MemoThread => ({
    blockId: null,
    propertyId: null,
    anchor: null,
    suggestion: null,
    outcome: null,
    author,
    resolvedAt: null,
    resolvedBy: null,
    createdAt: SAID_AT,
    comments: text === undefined || author === null ? [] : [createComment(author, `${thread.id}-1`, text)],
    ...thread,
})

/** Plays how the hub keeps what people say about pages. */
export const createFakeMemoComments = (first: readonly MemoThread[], me: MemoPerson) => {
    const threads = new Map(first.map((thread) => [thread.id, thread]))
    const done = () => new Response(null, { status: NO_CONTENT })
    const gone = () => createErrorResponse(404, GONE, '댓글이 없습니다')

    const save = (thread: MemoThread) => {
        threads.set(thread.id, thread)
        return createDataResponse(thread)
    }

    const answerComment = (commentId: string, rest: string, method: string, body: unknown) => {
        const thread = [...threads.values()].find(({ comments }) => comments.some(({ id }) => id === commentId))
        if (thread === undefined) return gone()
        const change = (edit: (comment: MemoThread['comments'][number]) => MemoThread['comments'][number]) =>
            save({ ...thread, comments: thread.comments.map((comment) => (comment.id === commentId ? edit(comment) : comment)) })
        if (rest.startsWith('reactions/')) {
            const emoji = decodeURIComponent(rest.slice('reactions/'.length))
            return change((comment) => {
                const others = comment.reactions.filter((reaction) => reaction.emoji !== emoji)
                const people = (comment.reactions.find((reaction) => reaction.emoji === emoji)?.people ?? []).filter((person) => person?.id !== me.id)
                const next = method === 'PUT' ? [...people, me] : people
                return { ...comment, reactions: next.length === 0 ? others : [...others, { emoji, people: next }] }
            })
        }
        if (method === 'PATCH') return change((comment) => ({ ...comment, text: textSchema.parse(body).text, editedAt: SAID_AT }))
        const comments = thread.comments.filter(({ id }) => id !== commentId)
        if (comments.length === 0 && thread.suggestion == null) threads.delete(thread.id)
        else save({ ...thread, comments })
        return done()
    }

    return {
        threads,
        answerPage: (pageId: string, method: string, body: unknown, state: string | null) => {
            if (method === 'GET') {
                const items = [...threads.values()].filter(
                    (thread) => thread.pageId === pageId && (thread.resolvedAt === null) === (state !== 'resolved'),
                )
                return createDataResponse({ items, nextCursor: null })
            }
            const { id, comment, ...place } = newThreadSchema.parse(body)
            const blockId = place.suggestion?.type === 'insert' ? place.suggestion.position.after : (place.blockId ?? null)
            return save(createMemoThread({ ...place, blockId, id, pageId, author: me, text: comment?.text }))
        },
        answerThread: (path: string, method: string, body: unknown) => {
            const [id = '', part] = path.split('/')
            const thread = threads.get(id)
            if (thread === undefined) return gone()
            if (part === 'comments') {
                const reply = replySchema.parse(body)
                return save({ ...thread, comments: [...thread.comments, createComment(me, reply.id, reply.text)] })
            }
            if (method === 'GET') return createDataResponse(thread)
            if (method === 'DELETE') {
                threads.delete(id)
                return done()
            }
            const { isResolved, outcome = null } = changeSchema.parse(body)
            return save({ ...thread, outcome, resolvedAt: outcome !== null || isResolved === true ? SAID_AT : null, resolvedBy: me })
        },
        answerComment: (path: string, method: string, body: unknown) => {
            const [id = '', ...rest] = path.split('/')
            return answerComment(id, rest.join('/'), method, body)
        },
    }
}
