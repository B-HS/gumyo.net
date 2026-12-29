import { infiniteQueryOptions } from '@tanstack/react-query'
import { fileApi } from '@entities/memo/file/file.api'
import type { MemoFileKind } from '@entities/memo/file/file.schema'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'

const FIRST_CURSOR = ''

export const memoFilesQueryOptions = (kind: MemoFileKind | null) =>
    infiniteQueryOptions({
        queryKey: MEMO_QUERY_KEY.FILES_OF(kind),
        queryFn: ({ pageParam, signal }) => fileApi.list(kind, pageParam, signal),
        initialPageParam: FIRST_CURSOR,
        getNextPageParam: ({ nextCursor }) => nextCursor,
        retry: false,
    })
