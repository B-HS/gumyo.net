'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { publicationApi } from '@entities/memo/publication/publication.api'
import type { Publication, PublicationSettings } from '@entities/memo/publication/publication.schema'
import { publicationsQueryOptions } from '@entities/memo/publication/publication.query'
import { getErrorMessage } from '@shared/api/api-error'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { useSendEverything } from '@features/memo/memo-store/use-send-everything'

/** Publishes memos and ends that. The hub does it, so all of it needs a connection. */
export const usePublicationCommands = () => {
    const queryClient = useQueryClient()
    const t = useTranslations('memo')
    const store = useMemoStore()
    const sendEverything = useSendEverything()

    const { queryKey } = publicationsQueryOptions()

    const showFailure = (error: unknown) =>
        toast.error(
            getErrorMessage(
                error,
                {
                    MEMO_SLUG_TAKEN: t('publishSlugTaken'),
                    MEMO_CANNOT_PUBLISH: t('publishRefused'),
                    MEMO_LIMIT_REACHED: t('publishLimit'),
                    VALIDATION_ERROR: t('publishSlugInvalid'),
                },
                t('publishFailed'),
            ),
        )

    /** Resolves to the publication as the hub has it, or to `null` when it refused. */
    const save = async (pageId: string, settings: Partial<PublicationSettings>) => {
        try {
            await sendEverything()
            const saved = await publicationApi.save(pageId, settings)
            await queryClient.cancelQueries({ queryKey })
            queryClient.setQueryData<readonly Publication[]>(queryKey, (former = []) => [saved, ...former.filter((other) => other.pageId !== pageId)])
            void store.sync()
            return saved
        } catch (error) {
            showFailure(error)
            return null
        }
    }

    /** Resolves to whether the address is closed now. */
    const stop = async (pageId: string) => {
        try {
            await publicationApi.stop(pageId)
        } catch (error) {
            showFailure(error)
            return false
        }
        await queryClient.cancelQueries({ queryKey })
        queryClient.setQueryData<readonly Publication[]>(queryKey, (former = []) => former.filter((other) => other.pageId !== pageId))
        void store.sync()
        toast.success(t('publishStopped'))
        return true
    }

    return { save, stop }
}
