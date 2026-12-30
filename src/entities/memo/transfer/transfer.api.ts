import { z } from 'zod'
import { memoValuesSchema } from '@entities/memo/database/value.schema'
import { memoPageSchema } from '@entities/memo/page/page.schema'
import type { ImportPage, ImportText } from '@entities/memo/transfer/import.type'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'

/** Many pages take their time, above all with a slow connection. */
const TIMEOUT_MS = 120_000

const importedSchema = createApiDataSchema(z.object({ results: z.array(z.object({ id: z.string(), status: z.enum(['created', 'rejected']) })) }))
const exportedSchema = createApiDataSchema(
    z.object({
        items: z.array(
            z.object({
                page: memoPageSchema,
                /** Missing for a page without a text, and for a locked one. */
                markdown: z.string().nullable(),
                fileIds: z.array(z.string()),
                values: memoValuesSchema.nullable(),
            }),
        ),
        /** What did not fit into the answer. */
        remainingIds: z.array(z.string()),
        missingIds: z.array(z.string()),
    }),
)
const databaseSchema = createApiDataSchema(z.object({ sources: z.array(z.object({ id: z.string() })) }))
const markdownSchema = createApiDataSchema(z.object({ markdown: z.string() }))
const doneSchema = createApiDataSchema(z.unknown())

export type NewImportedPage = Pick<ImportPage, 'id' | 'parentId' | 'kind' | 'title'> &
    Partial<Pick<ImportText, 'markdown' | 'createdAt' | 'updatedAt'>>
export type ExportedPage = z.output<typeof exportedSchema>['items'][number]

export const transferApi = {
    /** Makes many pages at once. One that the hub refuses keeps no other from coming, and the same id never comes twice. */
    importPages: async (pages: readonly NewImportedPage[]) =>
        (
            await clientFetch(createHubUrl('/api/memo/pages/import'), importedSchema, {
                method: 'POST',
                body: { pages },
                signal: AbortSignal.timeout(TIMEOUT_MS),
            })
        ).results,
    exportPages: (ids: readonly string[]) =>
        clientFetch(createHubUrl('/api/memo/pages/export'), exportedSchema, {
            method: 'POST',
            body: { ids },
            signal: AbortSignal.timeout(TIMEOUT_MS),
        }),
    /** The first source of a database, which came with it. */
    readSourceId: async (databaseId: string) => {
        const url = createHubUrl(`/api/memo/databases/${encodeURIComponent(databaseId)}`)
        return (await clientFetch(url, databaseSchema, { signal: AbortSignal.timeout(TIMEOUT_MS) })).sources[0]?.id ?? null
    },
    readMarkdown: async (pageId: string, signal?: AbortSignal) =>
        (await clientFetch(createHubUrl(`/api/memo/pages/${encodeURIComponent(pageId)}/markdown`), markdownSchema, { signal })).markdown,
    writeMarkdown: (pageId: string, markdown: string) =>
        clientFetch(createHubUrl(`/api/memo/pages/${encodeURIComponent(pageId)}/markdown`), doneSchema, {
            method: 'PUT',
            body: { markdown },
            signal: AbortSignal.timeout(TIMEOUT_MS),
        }),
}

export type TransferApi = typeof transferApi
