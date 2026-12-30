import { useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { toast } from 'sonner'
import { createMemoPageUrl } from '@entities/hub-memo/hub-memo-page-url'
import { hubMemoApi, type NewClip } from '@entities/hub-memo/hub-memo.api'
import type { ConnectionTarget } from '@entities/hub-memo/hub-memo.schema'
import { QUERY_KEY } from '@shared/query/query-key'

/** Sends something of a site to the memos. The notice that it worked leads to the memo. */
export const useClipCommands = (target: ConnectionTarget) => {
    const [pageId] = useState(() => crypto.randomUUID())

    const t = useTranslations('memoClip')
    const queryClient = useQueryClient()

    const carryOut = async (request: Promise<unknown>, openedId: string, notice: string) => {
        try {
            await request
        } catch {
            toast.error(t('failed'))
            return false
        }
        void queryClient.invalidateQueries({ queryKey: QUERY_KEY.HUB_MEMO.CONNECTIONS })
        toast.success(notice, {
            action: { label: t('open'), onClick: () => window.open(createMemoPageUrl(openedId), '_blank', 'noopener,noreferrer') },
        })
        return true
    }

    return {
        /** Trying again does not make another memo. */
        clip: ({ title, ...options }: Pick<NewClip, 'includesText' | 'isTask'> & { title: string }) =>
            carryOut(hubMemoApi.clip({ page: { id: pageId, title }, target, ...options }), pageId, t('created')),
        connect: (chosenId: string) => carryOut(hubMemoApi.connect(chosenId, crypto.randomUUID(), target), chosenId, t('joined')),
    }
}
