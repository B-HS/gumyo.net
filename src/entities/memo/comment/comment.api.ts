import { z } from 'zod'
import { memoThreadListSchema, memoThreadSchema, type NewThread, type ThreadState } from '@entities/memo/comment/comment.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'

const threadSchema = createApiDataSchema(memoThreadSchema)
const nothingSchema = createApiDataSchema(z.unknown())

const createPageUrl = (pageId: string, query?: Record<string, string | undefined>) =>
    createHubUrl(`/api/memo/pages/${encodeURIComponent(pageId)}/threads`, query)
const createThreadUrl = (threadId: string, rest = '') => createHubUrl(`/api/memo/threads/${encodeURIComponent(threadId)}${rest}`)
const createCommentUrl = (commentId: string, rest = '') => createHubUrl(`/api/memo/comments/${encodeURIComponent(commentId)}${rest}`)

/** What people say about pages. Every answer holds the whole conversation. */
export const commentApi = {
    list: (pageId: string, state: ThreadState, cursor: string, signal?: AbortSignal) =>
        clientFetch(createPageUrl(pageId, { state, cursor: cursor || undefined }), createApiDataSchema(memoThreadListSchema), { signal }),
    read: (threadId: string, signal?: AbortSignal) => clientFetch(createThreadUrl(threadId), threadSchema, { signal }),
    start: (pageId: string, { id, place: { blockId, anchor, propertyId }, text, suggestion }: NewThread) =>
        clientFetch(createPageUrl(pageId), threadSchema, {
            method: 'POST',
            body: {
                id,
                blockId: blockId ?? undefined,
                anchor: anchor ?? undefined,
                propertyId,
                suggestion: suggestion ?? undefined,
                comment: text === '' ? undefined : { text },
            },
        }),
    settle: (threadId: string, change: { isResolved: boolean } | { outcome: 'accepted' | 'rejected' }) =>
        clientFetch(createThreadUrl(threadId), threadSchema, { method: 'PATCH', body: change }),
    removeThread: (threadId: string) => clientFetch(createThreadUrl(threadId), nothingSchema, { method: 'DELETE' }),
    /** The id keeps an answer that is sent twice from standing there twice. */
    reply: (threadId: string, comment: { id: string; text: string }) =>
        clientFetch(createThreadUrl(threadId, '/comments'), threadSchema, { method: 'POST', body: comment }),
    change: (commentId: string, text: string) => clientFetch(createCommentUrl(commentId), threadSchema, { method: 'PATCH', body: { text } }),
    remove: (commentId: string) => clientFetch(createCommentUrl(commentId), nothingSchema, { method: 'DELETE' }),
    react: (commentId: string, emoji: string, isGiven: boolean) =>
        clientFetch(createCommentUrl(commentId, `/reactions/${encodeURIComponent(emoji)}`), threadSchema, { method: isGiven ? 'PUT' : 'DELETE' }),
}
