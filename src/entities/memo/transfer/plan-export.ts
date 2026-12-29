import type { MemoSourceMap } from '@entities/memo/database/database-parts'
import { comparePositions } from '@entities/memo/page/page-position'
import type { MemoPageMap } from '@entities/memo/page/page-tree'
import type { MemoPage } from '@entities/memo/page/page.schema'
import type { ExportItem, ExportTable } from '@entities/memo/transfer/export.type'

type PlanOptions = {
    pages: MemoPageMap
    sources: MemoSourceMap
    /** The folder or database whose content it is about, or `null` for everything. */
    rootId: string | null
    getName: (page: MemoPage) => string
}

const FORBIDDEN = /[\\/:*?"<>|\p{Cc}]+/gu
const NAME_MAX_LENGTH = 80
const FALLBACK_NAME = 'memo'

const createSafeName = (title: string) =>
    title
        .normalize('NFC')
        .replace(FORBIDDEN, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .replace(/^\.+/, '')
        .slice(0, NAME_MAX_LENGTH)
        .replace(/[. ]+$/, '') || FALLBACK_NAME

/** Gives names within folders, each only once. Windows and macOS do not tell large letters from small ones. */
export const createPathGiver = (paths: readonly string[] = []) => {
    const taken = new Set(paths.map((path) => path.toLowerCase()))
    return (folderPath: string, title: string, extension = '') => {
        const name = createSafeName(title)
        const find = (count: number): string => {
            const path = [folderPath, `${name}${count === 1 ? '' : ` ${count}`}${extension}`].filter(Boolean).join('/')
            return taken.has(path.toLowerCase()) ? find(count + 1) : path
        }
        const path = find(1)
        taken.add(path.toLowerCase())
        return path
    }
}

/** Gives every memo a place in the archive like the one that it has in the app. What is in the trash stays out, and so do templates. */
export const planExport = ({ pages, sources, rootId, getName }: PlanOptions) => {
    const givePath = createPathGiver()
    const items: ExportItem[] = []
    const tables: ExportTable[] = []
    const lockedIds: string[] = []
    const kept = [...pages.values()].filter(({ trashedAt, isTemplate, kind }) => trashedAt === null && !isTemplate && kind !== 'smart_folder')
    const keptIds = new Set(kept.map(({ id }) => id))
    const childrenOf = Map.groupBy(
        kept.toSorted((left, right) => comparePositions(left.position, right.position)),
        ({ parentId }) => (parentId !== null && keptIds.has(parentId) ? parentId : null),
    )

    const visitAll = (parentId: string | null, folderPath: string) =>
        (childrenOf.get(parentId) ?? []).forEach((page) => {
            visit(page, folderPath)
        })

    const visit = (page: MemoPage, folderPath: string) => {
        const path = givePath(folderPath, getName(page))
        if (page.kind === 'database') {
            const own = [...sources.values()].filter(({ databaseId, trashedAt }) => databaseId === page.id && trashedAt === null)
            own.forEach((source, index) =>
                tables.push({ sourceId: source.id, path: index === 0 ? path : givePath(folderPath, source.title || getName(page)) }),
            )
        }
        const isEmptyRow = page.sourceId !== null && page.documentRevision === null
        if (page.kind === 'page' && !isEmptyRow) {
            items.push({ id: page.id, path, title: getName(page), updatedAt: page.updatedAt })
            if (page.encryption !== null) lockedIds.push(page.id)
        }
        visitAll(page.id, path)
    }

    const root = rootId === null ? undefined : pages.get(rootId)
    if (root === undefined) visitAll(null, '')
    else if (root.kind === 'folder') visitAll(root.id, '')
    else visit(root, '')
    return { items, tables, lockedIds }
}
