'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { ListSkeleton, type ListSkeletonProps } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'

type UnloadedListProps = Pick<ListSkeletonProps, 'label' | 'variant' | 'count'> & {
    isError: boolean
    failure: { title: string; description?: string }
    onRetry: () => Promise<unknown>
}

/** Stands where a list of the hub will be: the shape of its rows, or that it could not be read. */
export const UnloadedList: FC<UnloadedListProps> = ({ isError, failure, onRetry, ...skeleton }) => {
    const t = useTranslations('memo')

    if (!isError) return <ListSkeleton {...skeleton} />
    return (
        <LoadError
            title={failure.title}
            description={failure.description ?? t('publishLoadFailedDescription')}
            retryLabel={t('retry')}
            onRetry={() => onRetry()}
        />
    )
}
