import { type QueryClient, queryOptions } from '@tanstack/react-query'
import { BODY_SCHEMA_VERSION } from '@entities/memo/body/body-document'
import { memoVersionQueryOptions } from '@entities/memo/history/history.query'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'

/** What a version changed in the one before it. `null` means that the version has a kind of block that this screen does not know. */
export const memoComparisonQueryOptions = (pageId: string, versionId: string, earlierId: string | null) =>
    queryOptions({
        queryKey: MEMO_QUERY_KEY.COMPARISON(pageId, versionId, earlierId),
        queryFn: async ({ client }: { client: QueryClient }) => {
            const read = (id: string) => client.fetchQuery(memoVersionQueryOptions(pageId, id))
            const [later, earlier] = await Promise.all([read(versionId), earlierId === null ? null : read(earlierId)])
            if (Math.max(later.schemaVersion, earlier?.schemaVersion ?? 0) > BODY_SCHEMA_VERSION) return null

            const { compareBodies } = await import('@features/memo/body-compare/compare-bodies')
            const formerTitle = earlier === null || earlier.title === later.title ? null : earlier.title
            return { ...compareBodies(earlier?.update ?? null, later.update), title: later.title, formerTitle }
        },
        staleTime: Infinity,
        retry: false,
    })
