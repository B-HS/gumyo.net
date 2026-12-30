'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { toast } from 'sonner'
import { hubMemoApi, type NewBlogDraft } from '@entities/hub-memo/hub-memo.api'
import type { BlogDraft } from '@entities/hub-memo/hub-memo.schema'
import { createBlogEditorHref } from '@features/memo/connection/connection-href'
import { useSendEverything } from '@features/memo/memo-store/use-send-everything'
import { ApiError, getErrorMessage, isApiError } from '@shared/api/api-error'
import { getRetrySeconds } from '@shared/api/retry-wait'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { QUERY_KEY } from '@shared/query/query-key'

const CONFLICT = 'BLOG_POST_CONFLICT'
const MAX_PARTS = 10
const LONGEST_WAIT_SECONDS = 60
const MS_PER_SECOND = 1000
const NAMED_FILES = 3

/** Sends a memo to the blog as a draft. Nothing of it is published. */
export const useBlogCommand = (pageId: string) => {
    const [requestId] = useState(() => crypto.randomUUID())

    const t = useTranslations('memo')
    const queryClient = useQueryClient()
    const sendEverything = useSendEverything()

    /** The hub copies many pictures in parts, and says after how long the same request goes on with the rest. */
    const sendUntilDone = async (draft: NewBlogDraft, count = 1): Promise<BlogDraft> => {
        try {
            return await hubMemoApi.sendToBlog(pageId, draft)
        } catch (error) {
            const seconds = isApiError(error) && error.status === HTTP_STATUS.SERVICE_UNAVAILABLE ? getRetrySeconds(error.details) : null
            if (seconds === null || seconds > LONGEST_WAIT_SECONDS || count >= MAX_PARTS) throw error
            await new Promise((resolve) => setTimeout(resolve, seconds * MS_PER_SECOND))
            return sendUntilDone(draft, count + 1)
        }
    }

    const describeMissing = (count: number, files: BlogDraft['missingFiles']) => {
        const named = files.slice(0, NAMED_FILES).map(({ name, reason }) => `${name} (${t(`connection.blogMissingReason.${reason}`)})`)
        return [t('connection.blogMissing', { count }), named.join(', ')].filter((part) => part !== '').join(' ')
    }

    /** Resolves to `conflict` when the post was changed in the blog since, or is about to be published. */
    const send = async (options: Pick<NewBlogDraft, 'isNew' | 'overwrites'>) => {
        try {
            await sendEverything()
            const { connection, missingFileCount, missingFiles } = await sendUntilDone({ id: requestId, ...options })
            void queryClient.invalidateQueries({ queryKey: QUERY_KEY.HUB_MEMO.CONNECTIONS })
            toast.success(t('connection.blogSent'), {
                description: missingFileCount > 0 ? describeMissing(missingFileCount, missingFiles) : undefined,
                action: {
                    label: t('connection.open'),
                    onClick: () => window.open(createBlogEditorHref(connection.postId), '_blank', 'noopener,noreferrer'),
                },
            })
            return 'done' as const
        } catch (error) {
            if (error instanceof ApiError && error.code === CONFLICT) return 'conflict' as const
            toast.error(getErrorMessage(error, { MEMO_NOT_ALLOWED: t('connection.blogRefused') }, t('connection.blogFailed')))
            return 'failed' as const
        }
    }

    return { send }
}
