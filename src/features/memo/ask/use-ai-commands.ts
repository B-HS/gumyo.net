'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { connectAiProvider, deleteAiProvider, updateAiProvider } from '@entities/ai/ai.api'
import type { AiProvider, AiProviderName, AiSwitchStatus } from '@entities/ai/ai.type'
import { indexApi } from '@entities/memo/ask/ask.api'
import type { IndexSettings } from '@entities/memo/ask/ask.schema'
import { useAskError } from '@features/memo/ask/use-ask-error'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'
import { QUERY_KEY } from '@shared/query/query-key'

/** What the user can do with the AIs that answer, and with what the hub prepares for questions. Each says why it did not work. */
export const useAiCommands = () => {
    const queryClient = useQueryClient()
    const t = useTranslations('memo')
    const getError = useAskError()

    const run = async (task: () => Promise<unknown>) => {
        try {
            await task()
            return true
        } catch (error) {
            toast.error(getError(error))
            return false
        }
    }

    const refresh = () => queryClient.invalidateQueries({ queryKey: QUERY_KEY.AI.ALL })

    return {
        /** The hub asks the provider first, and rejects a key that does not work. The key is kept nowhere in the browser. */
        connect: async (provider: AiProviderName, apiKey: string) => {
            await connectAiProvider({ provider, credentials: { apiKey } })
            await refresh()
            toast.success(t('aiConnected'))
        },
        setStatus: ({ id }: AiProvider, status: AiSwitchStatus) =>
            run(async () => {
                await updateAiProvider(id, { status })
                await refresh()
            }),
        disconnect: ({ id }: AiProvider) =>
            run(async () => {
                await deleteAiProvider(id)
                await refresh()
                toast(t('aiDisconnected'))
            }),
        chooseIndexer: (indexer: IndexSettings['indexer']) =>
            run(async () => queryClient.setQueryData<IndexSettings>(MEMO_QUERY_KEY.INDEX, await indexApi.choose(indexer))),
    }
}
