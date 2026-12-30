'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { useConnectAiProvider, useDeleteAiProvider, useUpdateAiProvider } from '@entities/ai/ai.query'
import type { AiKeyProviderName, AiProvider, AiSwitchStatus } from '@entities/ai/ai.type'
import { indexApi } from '@entities/memo/ask/ask.api'
import type { IndexSettings } from '@entities/memo/ask/ask.schema'
import { useAskError } from '@features/memo/ask/use-ask-error'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'

const isDone = (request: Promise<unknown>) =>
    request.then(
        () => true,
        () => false,
    )

/** What the user can do with the AIs that answer, and with what the hub prepares for questions. Each says why it did not work. */
export const useAiCommands = () => {
    const queryClient = useQueryClient()
    const t = useTranslations('memo')
    const toErrorMessage = useAskError()
    const { connect } = useConnectAiProvider(t('aiConnected'))
    const { mutateAsync: update } = useUpdateAiProvider({ getSuccessMessage: () => undefined, toErrorMessage })
    const { mutateAsync: remove } = useDeleteAiProvider({ successMessage: t('aiDisconnected'), toErrorMessage })

    return {
        /** The hub asks the provider first, and rejects a key that does not work. The key is kept nowhere in the browser. */
        connect: (provider: AiKeyProviderName, apiKey: string) => connect({ provider, credentials: { apiKey } }),
        setStatus: ({ id }: AiProvider, status: AiSwitchStatus) => isDone(update({ id, status })),
        disconnect: ({ id }: AiProvider) => isDone(remove(id)),
        chooseIndexer: async (indexer: IndexSettings['indexer']) => {
            try {
                queryClient.setQueryData<IndexSettings>(MEMO_QUERY_KEY.INDEX, await indexApi.choose(indexer))
                return true
            } catch (error) {
                toast.error(toErrorMessage(error))
                return false
            }
        },
    }
}
