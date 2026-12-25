'use client'

import type { UseInfiniteQueryResult } from '@tanstack/react-query'
import type { FC } from 'react'
import { isApiError } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { CountText } from '@shared/ui/count-text'
import { InfiniteListEnd } from '@shared/ui/infinite-list-end'

export type ArticleListEndProps = {
    articleCount: number
    list: Pick<UseInfiniteQueryResult, 'hasNextPage' | 'isFetchingNextPage' | 'isFetchNextPageError' | 'error' | 'fetchNextPage'>
}

const LABELS = {
    more: '더 불러오기',
    loading: '불러오는 중',
    loadingName: '다음 기사 불러오는 중',
    end: '마지막 기사입니다',
    errorTitle: '다음 기사를 불러오지 못했습니다',
    errorDescription: '이미 불러온 기사는 그대로 남아 있습니다. 잠시 뒤 다시 시도해 주세요.',
    retry: '다시 시도',
} as const
const RATE_LIMITED_DESCRIPTION = '검색이 잦습니다. 잠시 뒤 다시 시도해 주세요.'

const isRateLimited = (error: unknown) => isApiError(error) && error.status === HTTP_STATUS.TOO_MANY_REQUESTS

/** End of a list of articles. It loads the next page when it comes into view, but never after a failure. */
export const ArticleListEnd: FC<ArticleListEndProps> = ({ articleCount, list }) => {
    const { hasNextPage, isFetchingNextPage, isFetchNextPageError, error, fetchNextPage } = list
    const loadingStatus = isFetchingNextPage ? 'loading' : 'idle'

    const handleLoadMore = async () => {
        await fetchNextPage()
    }

    return (
        <InfiniteListEnd
            isAutoLoaded
            status={isFetchNextPageError ? 'error' : loadingStatus}
            hasMore={hasNextPage}
            leading={<CountText label='기사' value={articleCount} unit='개 표시' />}
            labels={{ ...LABELS, errorDescription: isRateLimited(error) ? RATE_LIMITED_DESCRIPTION : LABELS.errorDescription }}
            onLoadMore={handleLoadMore}
        />
    )
}
