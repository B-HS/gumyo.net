'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { requestBlock, requestUnblock } from '@entities/iidx-rank/block/block.api'
import { blockListQueryOptions } from '@entities/iidx-rank/block/block.query-options'
import { useToastMutation } from '@shared/hooks/use-toast-mutation'
import { IIDX_QUERY_KEY } from '@shared/iidx-rank/query/query-key'

const BLOCK_DEPENDENT_KEYS = [IIDX_QUERY_KEY.BLOCK.ALL, IIDX_QUERY_KEY.BOARD.ALL]

export const useBlockedUsers = (enabled: boolean) => useQuery({ ...blockListQueryOptions(), enabled })

export const useBlockUser = () => {
    const t = useTranslations('board')

    return useToastMutation({
        mutationFn: requestBlock,
        successMessage: t('blockSuccess'),
        toErrorMessage: () => t('blockError'),
        invalidate: BLOCK_DEPENDENT_KEYS,
    })
}

export const useUnblockUser = () => {
    const t = useTranslations('board')

    return useToastMutation({
        mutationFn: requestUnblock,
        successMessage: t('unblockSuccess'),
        toErrorMessage: () => t('unblockError'),
        invalidate: BLOCK_DEPENDENT_KEYS,
    })
}
