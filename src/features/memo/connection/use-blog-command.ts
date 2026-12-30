'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { toast } from 'sonner'
import { hubMemoApi, type NewBlogDraft } from '@entities/hub-memo/hub-memo.api'
import { createBlogEditorHref } from '@features/memo/connection/connection-href'
import { useSendEverything } from '@features/memo/memo-store/use-send-everything'
import { ApiError, getErrorMessage } from '@shared/api/api-error'
import { QUERY_KEY } from '@shared/query/query-key'

const CONFLICT = 'BLOG_POST_CONFLICT'

/** Sends a memo to the blog as a draft. Nothing of it is published. */
export const useBlogCommand = (pageId: string) => {
    const [requestId] = useState(() => crypto.randomUUID())

    const t = useTranslations('memo')
    const queryClient = useQueryClient()
    const sendEverything = useSendEverything()

    /** Resolves to `conflict` when the post was changed in the blog since, or is about to be published. */
    const send = async (options: Pick<NewBlogDraft, 'isNew' | 'overwrites'>) => {
        try {
            await sendEverything()
            const { connection, missingFileCount } = await hubMemoApi.sendToBlog(pageId, { id: requestId, ...options })
            void queryClient.invalidateQueries({ queryKey: QUERY_KEY.HUB_MEMO.CONNECTIONS })
            toast.success(t('connection.blogSent'), {
                description: missingFileCount > 0 ? t('connection.blogMissing', { count: missingFileCount }) : undefined,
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
