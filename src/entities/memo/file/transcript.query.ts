import { queryOptions } from '@tanstack/react-query'
import { fileApi } from '@entities/memo/file/file.api'
import { readPendingTranscripts } from '@entities/memo/file/pending-transcripts'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'

/** What was heard in a sound. This device may know it before the hub does. */
export const transcriptQueryOptions = (fileId: string) =>
    queryOptions({
        queryKey: MEMO_QUERY_KEY.TRANSCRIPT(fileId),
        queryFn: async ({ signal }) => readPendingTranscripts()[fileId] ?? fileApi.readTranscript(fileId, signal),
        retry: false,
    })
