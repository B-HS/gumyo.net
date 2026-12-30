import type { MemoPerson } from '@entities/memo/access/access.schema'
import type { MemoSource, MemoView } from '@entities/memo/database/database.schema'
import type { MemoPage } from '@entities/memo/page/page.schema'
import type { PublicRow, PublicSource, PublicView } from '@entities/memo/publication/public-database.schema'

const POSITION_LENGTH = 6
const PUBLIC_DATABASE = 'public'

const BLANK_PAGE = {
    kind: 'page',
    systemName: null,
    parentId: null,
    sourceId: null,
    itemNumber: null,
    isTemplate: false,
    values: {},
    position: '',
    title: '',
    icon: null,
    cover: null,
    style: null,
    filter: null,
    favoritePosition: null,
    isPinned: false,
    isReadOnly: true,
    archivedAt: null,
    trashedAt: null,
    expiresAt: null,
    trashRootId: null,
    isPublished: false,
    isShared: false,
    share: null,
    encryption: null,
    documentRevision: null,
    snippet: null,
    digest: null,
    tags: [],
    createdBy: null,
    updatedBy: null,
    ownerId: null,
    verification: null,
    visitedAt: null,
    notify: null,
    seq: 0,
    createdAt: '',
    updatedAt: '',
} as const satisfies Omit<MemoPage, 'id'>

/** Turns a row of the hub into one that the views of the app can draw. Its place is the one that the hub has given it. */
export const toVisitorRow = (row: PublicRow, sourceId: string, index = 0): MemoPage => ({
    ...BLANK_PAGE,
    id: row.id,
    title: row.title,
    icon: row.icon,
    cover: row.cover,
    values: row.values,
    sourceId,
    position: `${index}`.padStart(POSITION_LENGTH, '0'),
    itemNumber: row.itemNumber ?? null,
    createdBy: row.createdBy ?? null,
    updatedBy: row.updatedBy ?? null,
    createdAt: row.createdAt ?? '',
    updatedAt: row.updatedAt ?? '',
})

/** The rows, and the pages that their relations lead to. */
export const createVisitorPages = (rows: readonly PublicRow[], sourceId: string): ReadonlyMap<string, MemoPage> => {
    const related = rows.flatMap((row) => Object.entries(row.related).map(([id, title]) => [id, { ...BLANK_PAGE, id, title }] as const))
    return new Map([...related, ...rows.map((row, index) => [row.id, toVisitorRow(row, sourceId, index)] as const)])
}

/** The hub says who somebody is only by the name, so that stands for the id as well. */
export const listVisitorPeople = (rows: readonly PublicRow[]): readonly MemoPerson[] => {
    const names = rows.flatMap(({ values, createdBy, updatedBy }) => [
        ...Object.values(values).flatMap((value) => ('person' in value ? value.person : [])),
        ...[createdBy, updatedBy].filter((name) => name != null),
    ])
    return [...new Set(names)].map((name) => ({ id: name, name, image: null }))
}

/** The parts that visitors do not get are as if nobody had set them. There is nothing for them to press. */
export const toVisitorSource = (source: PublicSource): MemoSource => ({
    ...source,
    properties: source.properties.filter(({ type }) => type !== 'button'),
    databaseId: PUBLIC_DATABASE,
    position: '',
    settings: { layout: {} },
    trashedAt: null,
})

export const toVisitorView = (view: PublicView): MemoView => ({ ...view, pageId: PUBLIC_DATABASE, position: '', preference: null })
