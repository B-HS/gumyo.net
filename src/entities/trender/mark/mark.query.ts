import { type InfiniteData, infiniteQueryOptions, queryOptions, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { ArticlePage } from '@entities/trender/article/article.schema'
import {
    type BookmarkTarget,
    getBookmarkedArticles,
    getMarks,
    markArticleViewed,
    type MarkTargets,
    setBookmark,
} from '@entities/trender/mark/mark.api'
import type { Marks } from '@entities/trender/mark/mark.schema'
import { optimisticMutationOptions } from '@shared/query/optimistic-mutation'
import { TRENDER_QUERY_KEY } from '@shared/trender/query/query-key'

type BookmarkInput = { userId: string; isBookmarked: boolean }
type ArticleViewInput = { userId: string; articleId: number }
type MarksKey = ReturnType<typeof TRENDER_QUERY_KEY.MARKS.LIST>
type BookmarkedArticles = InfiniteData<ArticlePage, string>

type MarkMutation<Input> = {
    mutationFn: (input: Input) => Promise<unknown>
    updateMarks: (marks: Marks, input: Input) => Marks
    updateBookmarkedArticles?: (list: BookmarkedArticles, input: Input) => BookmarkedArticles
    failureMessage?: string
    scopeId?: string
}

const FIRST_CURSOR = ''
const GUEST_KEY = ''
const BOOKMARK_FAILURE_MESSAGE = '북마크 처리에 실패했습니다'

const isNarrowed = (previousKey: MarksKey | undefined, userId: string | null, { articleIds = [], reportIds = [] }: MarkTargets) => {
    if (previousKey === undefined) return false
    const [, , previousUserId, , previous] = previousKey

    return (
        previousUserId === userId &&
        articleIds.every((id) => previous.articleIds.includes(id)) &&
        reportIds.every((id) => previous.reportIds.includes(id))
    )
}

const marksQueryOptions = (userId: string | null, targets: MarkTargets) =>
    queryOptions({
        queryKey: TRENDER_QUERY_KEY.MARKS.LIST(userId ?? GUEST_KEY, targets),
        queryFn: () => getMarks(targets),
        placeholderData: (marks, previousQuery) => (isNarrowed(previousQuery?.queryKey, userId, targets) ? marks : undefined),
        enabled: userId !== null && [targets.articleIds, targets.reportIds].some((ids) => ids !== undefined && ids.length > 0),
    })

const bookmarkedArticlesQueryOptions = (userId: string | null) =>
    infiniteQueryOptions({
        queryKey: TRENDER_QUERY_KEY.BOOKMARKS(userId ?? GUEST_KEY),
        queryFn: ({ pageParam }) => getBookmarkedArticles(pageParam),
        initialPageParam: FIRST_CURSOR,
        getNextPageParam: ({ nextCursor }) => nextCursor,
        enabled: userId !== null,
        refetchOnWindowFocus: false,
    })

/**
 * Reads the marks of one group of rows. Every row of the group passes the same ids, so the group sends one request.
 * @param userId - `null` for a guest, who never asks the hub
 */
export const useMarks = (userId: string | null, targets: MarkTargets) => useQuery(marksQueryOptions(userId, targets))

export const useBookmarkedArticles = (userId: string | null) => useInfiniteQuery(bookmarkedArticlesQueryOptions(userId))

const useMarkMutation = <Input extends { userId: string }>({
    mutationFn,
    updateMarks,
    updateBookmarkedArticles,
    failureMessage,
    scopeId,
}: MarkMutation<Input>) => {
    const queryClient = useQueryClient()
    const createChanges = ({ userId }: Input) => [
        optimisticMutationOptions<Marks, Input>({
            queryClient,
            queryKey: TRENDER_QUERY_KEY.MARKS.ALL(userId),
            mutationFn,
            update: (marks) => marks,
        }),
        ...(updateBookmarkedArticles === undefined
            ? []
            : [
                  optimisticMutationOptions<BookmarkedArticles, Input>({
                      queryClient,
                      queryKey: TRENDER_QUERY_KEY.BOOKMARKS(userId),
                      mutationFn,
                      update: updateBookmarkedArticles,
                  }),
              ]),
    ]

    return useMutation({
        mutationFn,
        networkMode: 'always',
        scope: scopeId === undefined ? undefined : { id: scopeId },
        onMutate: async (input: Input, context) => {
            const snapshots = await Promise.all(createChanges(input).map(({ onMutate }) => onMutate?.(input, context)))
            queryClient.setQueriesData<Marks>({ queryKey: TRENDER_QUERY_KEY.MARKS.ALL(input.userId) }, (marks) =>
                marks === undefined ? undefined : updateMarks(marks, input),
            )
            return snapshots
        },
        onError: (_error, _input, snapshots) => {
            snapshots?.forEach((snapshot) => snapshot?.restore())
            if (failureMessage !== undefined) toast.error(failureMessage)
        },
        onSettled: (data, error, input, _snapshots, context) => {
            createChanges(input).forEach(({ onSettled }) => onSettled?.(data, error, input, undefined, context))
        },
    })
}

const changeId = (ids: readonly number[], id: number, isIncluded: boolean) => [...ids.filter((item) => item !== id), ...(isIncluded ? [id] : [])]

const removeArticle = (list: BookmarkedArticles, articleId: number) => ({
    ...list,
    pages: list.pages.map((page) => ({ ...page, articles: page.articles.filter(({ id }) => id !== articleId) })),
})

/** Bookmarks one article or report. Quick repeated clicks are sent in order, so the last one decides what is stored. */
export const useSetBookmark = ({ type, id }: BookmarkTarget) =>
    useMarkMutation<BookmarkInput>({
        mutationFn: ({ isBookmarked }) => setBookmark({ type, id }, isBookmarked),
        updateMarks: (marks, { isBookmarked }) =>
            type === 'article'
                ? { ...marks, bookmarkedArticleIds: changeId(marks.bookmarkedArticleIds, id, isBookmarked) }
                : { ...marks, bookmarkedReportIds: changeId(marks.bookmarkedReportIds, id, isBookmarked) },
        updateBookmarkedArticles: type === 'article' ? (list, { isBookmarked }) => (isBookmarked ? list : removeArticle(list, id)) : undefined,
        failureMessage: BOOKMARK_FAILURE_MESSAGE,
        scopeId: `trender-bookmark-${type}-${id}`,
    })

/** Marks an article as read. A failure stays silent, because the visitor did not ask for it. */
export const useMarkArticleViewed = () =>
    useMarkMutation<ArticleViewInput>({
        mutationFn: ({ articleId }) => markArticleViewed(articleId),
        updateMarks: (marks, { articleId }) => ({ ...marks, viewedArticleIds: changeId(marks.viewedArticleIds, articleId, true) }),
    })
