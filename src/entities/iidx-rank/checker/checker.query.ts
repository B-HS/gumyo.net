'use client'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { refreshChecker, saveRecord } from '@entities/iidx-rank/checker/checker.api'
import type { RecordInput } from '@entities/iidx-rank/checker/checker.dto'
import { checkerQueryOptions } from '@entities/iidx-rank/checker/checker.query-options'
import { useToastMutation } from '@shared/hooks/use-toast-mutation'
import { getSaveErrorKey } from '@shared/iidx-rank/lib/get-save-error-key'
import { IIDX_QUERY_KEY } from '@shared/iidx-rank/query/query-key'

export const useChecker = (userId: string, enabled: boolean) => useQuery({ ...checkerQueryOptions(userId), enabled })

export const useSaveRecord = (userId: string, shouldNotifySuccess = true) => {
    const t = useTranslations()

    return useToastMutation({
        mutationFn: (input: RecordInput) => saveRecord(userId, input),
        successMessage: shouldNotifySuccess ? t('checker.recordSaveSuccess') : undefined,
        toErrorMessage: (error) => t(getSaveErrorKey(error, 'checker.recordSaveError')),
        invalidate: [IIDX_QUERY_KEY.CHECKER.RECORDS(userId)],
    })
}

export const useRefreshChecker = (userId: string) => {
    const t = useTranslations('checker')
    const queryClient = useQueryClient()
    const recordsKey = IIDX_QUERY_KEY.CHECKER.RECORDS(userId)

    return useToastMutation({
        mutationFn: () => refreshChecker(),
        toErrorMessage: () => t('refreshRecordsError'),
        invalidate: [recordsKey],
        onSuccess: () => {
            if (queryClient.getQueryState(recordsKey)?.status === 'error') return
            toast.success(t('refreshRecordsSuccess'))
        },
    })
}
