'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { postImportRecords } from '@entities/iidx-rank/eamusement/eamusement.api'
import type { ImportChannel, ImportInput } from '@entities/iidx-rank/eamusement/eamusement.dto'
import { importStatusQueryOptions } from '@entities/iidx-rank/eamusement/eamusement.query-options'
import { useToastMutation } from '@shared/hooks/use-toast-mutation'
import { IIDX_QUERY_KEY } from '@shared/iidx-rank/query/query-key'

const IMPORT_SCOPE_ID = 'eamusement-import'

type ImportRecordsOptions = {
    viewerId: string
    channelHint?: ImportChannel
    isSuccessToastEnabled?: boolean
}

export const useImportStatus = (enabled: boolean) => useQuery({ ...importStatusQueryOptions(), enabled })

export const useImportRecords = ({ viewerId, channelHint, isSuccessToastEnabled = true }: ImportRecordsOptions) => {
    const t = useTranslations('settings')

    return useToastMutation({
        mutationFn: (input: ImportInput) => postImportRecords(viewerId, input, channelHint),
        successMessage: isSuccessToastEnabled ? t('eamusementImportSuccess') : undefined,
        invalidate: [IIDX_QUERY_KEY.CHECKER.ALL, IIDX_QUERY_KEY.PROFILE.ALL, IIDX_QUERY_KEY.USERS.ALL, IIDX_QUERY_KEY.EAMUSEMENT.ALL],
        scope: { id: IMPORT_SCOPE_ID },
    })
}
