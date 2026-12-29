'use client'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { toast } from 'sonner'
import { type PushStatus, readPushStatus, startPush, stopPush } from '@features/memo/push/push-subscription'
import { getErrorMessage } from '@shared/api/api-error'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'

/** Whether this browser is told of something while the app is closed. `status` is `undefined` until the browser has answered. */
export const usePush = () => {
    const [isPending, setIsPending] = useState(false)

    const queryClient = useQueryClient()
    const t = useTranslations('memo')
    const { data: status } = useQuery({ queryKey: MEMO_QUERY_KEY.PUSH_STATUS, queryFn: readPushStatus, networkMode: 'always', staleTime: 0 })

    const run = async (task: () => Promise<PushStatus>) => {
        setIsPending(true)
        try {
            queryClient.setQueryData(MEMO_QUERY_KEY.PUSH_STATUS, await task())
        } catch (error) {
            toast.error(getErrorMessage(error, {}, t('pushFailed')))
            void queryClient.invalidateQueries({ queryKey: MEMO_QUERY_KEY.PUSH_STATUS })
        } finally {
            setIsPending(false)
        }
        void queryClient.invalidateQueries({ queryKey: MEMO_QUERY_KEY.DEVICES })
    }

    return {
        status,
        isPending,
        /** Has to be called from a press, or the browser does not ask the user. */
        start: () => run(startPush),
        stop: () =>
            run(async () => {
                await stopPush()
                return 'off'
            }),
    }
}
