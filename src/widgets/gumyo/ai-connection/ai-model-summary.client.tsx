'use client'

import { useQuery } from '@tanstack/react-query'
import type { FC } from 'react'
import { aiModelsQueryOptions } from '@entities/ai/ai.query-options'
import type { AiProvider } from '@entities/ai/ai.type'
import { formatCount } from '@shared/ui/format-count'
import { Timestamp } from '@shared/ui/timestamp'

type AiModelSummaryProps = { connection: Pick<AiProvider, 'provider' | 'status' | 'modelsFetchedAt'>; isRefreshing: boolean }

/** Number of models and when they were read. The hub lists the models of an active connection only. */
export const AiModelSummary: FC<AiModelSummaryProps> = ({ connection: { provider, status, modelsFetchedAt }, isRefreshing }) => {
    const isActive = status === 'active'
    const { data: models, isError } = useQuery({ ...aiModelsQueryOptions(provider), enabled: isActive })

    if (isRefreshing) return <span className='text-2xs text-muted-foreground'>갱신하는 중</span>

    return (
        <span className='flex items-center gap-2 whitespace-nowrap'>
            {isActive && models ? <span className='tabular-nums'>{formatCount(models.length)}개</span> : null}
            {isActive && !models && isError ? <span className='text-2xs text-muted-foreground'>수를 읽지 못함</span> : null}
            {modelsFetchedAt ? <Timestamp value={modelsFetchedAt} /> : <span className='text-2xs text-muted-foreground'>갱신 안 함</span>}
        </span>
    )
}
