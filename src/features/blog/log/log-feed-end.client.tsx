'use client'

import { type FC, use } from 'react'
import { LogFeedContext } from '@features/blog/log/log-feed-context.client'
import { LogFeedCount } from '@features/blog/log/log-feed-count'
import { LogFeedEndMarker } from '@features/blog/log/log-feed-end-marker'
import { LOG_END_LABEL } from '@features/blog/log/log-feed.constant'
import { InfiniteListEnd, type InfiniteListEndProps } from '@shared/ui/infinite-list-end'

const LABELS = {
    more: '더 불러오기',
    loading: '불러오는 중',
    loadingName: '다음 로그 불러오는 중',
    end: LOG_END_LABEL.FULL,
    errorTitle: '다음 로그를 불러오지 못했습니다',
    errorDescription: '이미 불러온 로그는 그대로 남아 있습니다. 잠시 뒤 다시 시도해 주세요.',
    retry: '다시 시도',
} as const satisfies InfiniteListEndProps['labels']

export const LogFeedEnd: FC = () => {
    const { status, hasMore, loadedCount, total, nextPageHref, oldestCreatedAt, loadMore } = use(LogFeedContext)

    return (
        <InfiniteListEnd
            status={status}
            hasMore={hasMore}
            labels={LABELS}
            leading={<LogFeedCount shownCount={loadedCount} totalCount={total} />}
            end={oldestCreatedAt ? <LogFeedEndMarker oldestCreatedAt={oldestCreatedAt} /> : null}
            nextHref={nextPageHref}
            isAutoLoaded
            onLoadMore={loadMore}
        />
    )
}
