'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { InfiniteListEnd } from '@shared/ui/infinite-list-end'

type ListEndProps = {
    hasNextPage: boolean
    isFetchingNextPage: boolean
    isFetchNextPageError: boolean
    onLoadMore: () => Promise<unknown>
}

/** The end of a list that the hub gives in parts. It reads on by itself when it is in view, and after a failure only when the user says so. */
export const ListEnd: FC<ListEndProps> = ({ hasNextPage, isFetchingNextPage, isFetchNextPageError, onLoadMore }) => {
    const t = useTranslations('memo')

    if (!hasNextPage) return null

    const waiting = isFetchNextPageError ? 'error' : 'idle'

    return (
        <InfiniteListEnd
            status={isFetchingNextPage ? 'loading' : waiting}
            hasMore={hasNextPage}
            labels={{
                more: t('more'),
                loading: t('listEnd.loading'),
                loadingName: t('listEnd.loadingName'),
                end: t('listEnd.end'),
                errorTitle: t('listEnd.failed'),
                errorDescription: t('listEnd.failedDescription'),
                retry: t('retry'),
            }}
            isAutoLoaded
            onLoadMore={async () => {
                await onLoadMore()
            }}
        />
    )
}
