import { type QueryClient, queryOptions } from '@tanstack/react-query'
import { BODY_SCHEMA_VERSION } from '@entities/memo/body/body-document'
import { memoVersionQueryOptions } from '@entities/memo/history/history.query'
import type { MemoVersion } from '@entities/memo/history/history.schema'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'

/** Every version is the whole text, so the search for authors ends somewhere. */
const MAX_VERSIONS = 20

/** Who has written the lines of the first of the versions, which come the newest first. `null` means that a version has blocks that this screen does not know. */
export const memoAuthorsQueryOptions = (pageId: string, versions: readonly MemoVersion[]) =>
    queryOptions({
        queryKey: MEMO_QUERY_KEY.AUTHORS(pageId, versions[0]?.id ?? '', Math.min(versions.length, MAX_VERSIONS + 1)),
        queryFn: async ({ client }: { client: QueryClient }) => {
            const [first, ...others] = versions
            if (first === undefined) return null
            const newest = await client.fetchQuery(memoVersionQueryOptions(pageId, first.id))
            if (newest.schemaVersion > BODY_SCHEMA_VERSION) return null

            const waiting = others.slice(0, MAX_VERSIONS).values()
            const readNext = async () => {
                const { value: next } = waiting.next()
                if (next === undefined) return null
                const version = await client.fetchQuery(memoVersionQueryOptions(pageId, next.id))
                return version.schemaVersion > BODY_SCHEMA_VERSION ? null : version
            }
            const { findAuthors } = await import('@features/memo/body-compare/find-authors')
            return findAuthors(newest, readNext)
        },
        staleTime: Infinity,
        retry: false,
    })
