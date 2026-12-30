import { queryOptions, skipToken } from '@tanstack/react-query'
import { quickNoteApi } from '@entities/memo/quick-note/quick-note.api'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'

/** The quick notes about an address. Nobody is asked without one. */
export const quickNotesAboutQueryOptions = (url: string | null) =>
    queryOptions({
        queryKey: MEMO_QUERY_KEY.QUICK_NOTES_ABOUT(url),
        queryFn: url === null ? skipToken : ({ signal }) => quickNoteApi.findAbout(url, signal),
        retry: false,
    })
