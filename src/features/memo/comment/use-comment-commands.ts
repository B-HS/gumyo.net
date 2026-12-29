'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { commentApi } from '@entities/memo/comment/comment.api'
import type { MemoThread, NewThread } from '@entities/memo/comment/comment.schema'
import { keepThread } from '@entities/memo/comment/thread-cache'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { getErrorMessage, isApiError } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'

const isGone = (error: unknown) => isApiError(error) && error.status === HTTP_STATUS.NOT_FOUND

/** Says something about a page and answers others. The hub keeps all of it, so it needs a connection. Each resolves to whether it worked. */
export const useCommentCommands = (pageId: string) => {
    const queryClient = useQueryClient()
    const store = useMemoStore()
    const t = useTranslations('memo')

    const report = (error: unknown) => {
        if (!isApiError(error)) console.error('[memo] 댓글을 바꾸지 못했다', error)
        const messages = {
            NETWORK: t('comment.needsConnection'),
            MEMO_NOT_ALLOWED: t('comment.notAllowed'),
            MEMO_PAGE_NOT_FOUND: t('comment.notAllowed'),
            MEMO_COMMENT_NOT_FOUND: t('comment.gone'),
            MEMO_BLOCK_NOT_FOUND: t('comment.blockGone'),
            MEMO_SUGGESTION_STALE: t('comment.stale'),
            MEMO_LIMIT_REACHED: t('comment.isFull'),
        }
        toast.error(getErrorMessage(error, messages, t('comment.failed')))
        return false
    }

    /** Runs what answers with the conversation as it is now. */
    const run = async (task: () => Promise<MemoThread>) => {
        try {
            const thread = await task()
            keepThread(queryClient, pageId, thread.id, thread)
            return true
        } catch (error) {
            return report(error)
        }
    }

    const readAgain = async (threadId: string) => {
        try {
            const thread = await commentApi.read(threadId)
            keepThread(queryClient, thread.pageId, threadId, thread)
        } catch (error) {
            if (isGone(error)) keepThread(queryClient, pageId, threadId, null)
            else if (!isApiError(error)) console.error('[memo] 댓글을 다시 읽지 못했다', error)
        }
    }

    const remove = async (task: () => Promise<unknown>) => {
        try {
            await task()
        } catch (error) {
            if (!isGone(error)) return report(error)
        }
        return true
    }

    return {
        /** Reads what somebody else has done. */
        readAgain,
        start: (thread: NewThread) => run(() => commentApi.start(pageId, thread)),
        reply: (threadId: string, comment: { id: string; text: string }) => run(() => commentApi.reply(threadId, comment)),
        change: (commentId: string, text: string) => run(() => commentApi.change(commentId, text)),
        react: (commentId: string, emoji: string, isGiven: boolean) => run(() => commentApi.react(commentId, emoji, isGiven)),
        resolve: (threadId: string, isResolved: boolean) => run(() => commentApi.settle(threadId, { isResolved })),
        /** The hub writes an accepted suggestion into the text, which comes back like any other change. */
        answerSuggestion: async (threadId: string, outcome: 'accepted' | 'rejected') => {
            await store.sync()
            const isDone = await run(() => commentApi.settle(threadId, { outcome }))
            if (isDone && outcome === 'accepted') void store.sync()
            return isDone
        },
        /** A conversation without a comment is gone as well. */
        removeComment: async (threadId: string, commentId: string) => {
            const isDone = await remove(() => commentApi.remove(commentId))
            if (isDone) await readAgain(threadId)
            return isDone
        },
        removeThread: async (threadId: string) => {
            const isDone = await remove(() => commentApi.removeThread(threadId))
            if (isDone) keepThread(queryClient, pageId, threadId, null)
            return isDone
        },
    }
}
