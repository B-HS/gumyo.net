import { getSchema } from '@tiptap/core'
import { prosemirrorJSONToYDoc } from '@tiptap/y-tiptap'
import * as Y from 'yjs'
import { BODY_FIELD } from '@entities/memo/body/body-document'
import { memoFileSchema } from '@entities/memo/file/file.schema'
import type { ImportApi } from '@entities/memo/transfer/run-import'
import type { NewImportedPage } from '@entities/memo/transfer/transfer.api'
import { BODY_SCHEMA_EXTENSIONS } from '@features/memo/body-schema/body-schema-extensions'
import { ApiError } from '@shared/api/api-error'
import { createMemoSource } from '@tests/support/create-memo-source'

const LINK = /^\[([^\]]*)\]\((\/app\/f\/[^)]+)\)$/

/** Reads only paragraphs and links to files, which is all that the import reads itself. */
const createBody = (markdown: string) => {
    const content = markdown
        .trim()
        .split('\n\n')
        .map((text) => {
            const [, label, href] = LINK.exec(text) ?? []
            const marks = href === undefined ? [] : [{ type: 'link', attrs: { href } }]
            return { type: 'paragraph', content: text === '' ? [] : [{ type: 'text', text: label ?? text, marks }] }
        })
    return prosemirrorJSONToYDoc(getSchema([...BODY_SCHEMA_EXTENSIONS]), { type: 'doc', content }, BODY_FIELD)
}

/** Plays the part of the hub that an import needs. `failNext` lets the next requests of a kind fail. */
export const createFakeImportApi = () => {
    const pages = new Map<string, NewImportedPage>()
    const bodies = new Map<string, Y.Doc>()
    const csv: { sourceId: string; id: string; csv: string }[] = []
    const files = new Map<string, { name: string; kind: string; blob: Blob }>()
    const requests: string[] = []
    const refusedTitles = new Set<string>()
    const refusedFiles = new Set<string>()
    const failures = new Map<string, Error[]>()

    const begin = (kind: string) => {
        requests.push(kind)
        const error = failures.get(kind)?.shift()
        if (error !== undefined) throw error
    }

    const api: ImportApi = {
        importPages: async (added) => {
            begin('pages')
            return added.map((page) => {
                const isRefused =
                    refusedTitles.has(page.title) || (page.parentId !== null && !pages.has(page.parentId) && !page.parentId.startsWith('row-'))
                if (isRefused) return { id: page.id, status: 'rejected' as const }
                if (!pages.has(page.id)) {
                    pages.set(page.id, page)
                    if (page.markdown !== undefined) bodies.set(page.id, createBody(page.markdown))
                }
                return { id: page.id, status: 'created' as const }
            })
        },
        readSourceId: async (databaseId) => `source-of-${databaseId}`,
        addCsv: async (sourceId, piece) => {
            begin('csv')
            if (!csv.some(({ id }) => id === piece.id)) csv.push({ sourceId, ...piece })
            return { source: createMemoSource({ id: sourceId, databaseId: '' }), rowCount: piece.csv.split('\n').length - 1, lostCount: 0 }
        },
        writeMarkdown: async (pageId, markdown) => {
            begin('markdown')
            pages.set(pageId, { id: pageId, parentId: null, kind: 'page', title: '', markdown })
            bodies.set(pageId, createBody(markdown))
        },
        read: async (pageId) => {
            const document = bodies.get(pageId) ?? new Y.Doc()
            return {
                revision: 1,
                schemaVersion: 2,
                update: Uint8Array.from(Y.encodeStateAsUpdate(document)),
                stateVector: Uint8Array.from(Y.encodeStateVector(document)),
            }
        },
        add: async (pageId, update) => {
            const document = bodies.get(pageId)
            if (document !== undefined) Y.applyUpdate(document, update)
            return { revision: 2, seq: 1 }
        },
        sendFile: async ({ id, blob, info }) => {
            begin('file')
            if (refusedFiles.has(info.name)) throw new ApiError('DRIVE_FILE_TOO_LARGE', undefined, { status: 413 })
            files.set(id, { name: info.name, kind: info.kind, blob })
            return memoFileSchema.parse({ ...info, id, status: 'ready', thumbnail: null, pageIds: [], createdAt: '2026-12-30T00:00:00.000Z' })
        },
    }

    const findPage = (title: string) => [...pages.values()].find((page) => page.title === title)

    return {
        api,
        pages,
        csv,
        files,
        requests,
        refusedTitles,
        refusedFiles,
        findPage,
        failNext: (kind: string, ...errors: Error[]) => failures.set(kind, errors),
        /** The names of the blocks of a text. */
        listBlocks: (title: string) =>
            (
                bodies
                    .get(findPage(title)?.id ?? '')
                    ?.getXmlFragment(BODY_FIELD)
                    .toArray() ?? []
            ).map((node) => (node instanceof Y.XmlElement ? node.nodeName : '')),
        /** The titles from the top down to a page. */
        getWay: (title: string): readonly string[] => {
            const climb = (id: string | null): readonly string[] => {
                const page = pages.get(id ?? '')
                return page === undefined ? [] : [...climb(page.parentId), page.title]
            }
            return climb(findPage(title)?.id ?? null)
        },
    }
}
