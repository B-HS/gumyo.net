import { infiniteQueryOptions } from '@tanstack/react-query'
import { hubArticleApi } from '@entities/hub-article/hub-article.api'
import { QUERY_KEY } from '@shared/query/query-key'

const FIRST_CURSOR = ''

/** Asked again whenever a list opens, because the bookmarks change on another site. */
export const bookmarkedArticlesQueryOptions = () =>
    infiniteQueryOptions({
        queryKey: QUERY_KEY.HUB_ARTICLE.BOOKMARKS,
        queryFn: ({ pageParam, signal }) => hubArticleApi.listBookmarked(pageParam, signal),
        initialPageParam: FIRST_CURSOR,
        getNextPageParam: ({ nextCursor }) => nextCursor,
        networkMode: 'always',
        refetchOnWindowFocus: false,
        retry: false,
        staleTime: 0,
    })
