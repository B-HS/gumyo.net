'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { deviceApi } from '@entities/memo/device/device.api'
import { getErrorMessage } from '@shared/api/api-error'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'

/** What the user can do with the browsers and apps that are told of something. */
export const useDeviceCommands = () => {
    const queryClient = useQueryClient()
    const t = useTranslations('memo')

    const run = async (task: () => Promise<void>) => {
        try {
            await task()
        } catch (error) {
            toast.error(getErrorMessage(error, {}, t('deviceFailed')))
        }
        await queryClient.invalidateQueries({ queryKey: MEMO_QUERY_KEY.DEVICES })
    }

    return {
        remove: (id: string) => run(async () => void (await deviceApi.remove(id))),
        test: (id: string) =>
            run(async () => {
                const { isDelivered } = await deviceApi.test(id)
                if (isDelivered) toast.success(t('deviceTestSent'))
                else toast.error(t('deviceTestFailed'))
            }),
    }
}
