import type { MemoPage } from '@entities/memo/page/page.schema'

const EDITED_AT = '2026-12-29T03:00:00.000Z'

export const createMemoPage = (page: Partial<MemoPage> & Pick<MemoPage, 'id'>): MemoPage => ({
    kind: 'page',
    systemName: null,
    parentId: null,
    sourceId: null,
    itemNumber: null,
    isTemplate: false,
    values: {},
    position: 'a0',
    title: '',
    icon: null,
    cover: null,
    style: null,
    filter: null,
    favoritePosition: null,
    isPinned: false,
    isReadOnly: false,
    archivedAt: null,
    trashedAt: null,
    expiresAt: null,
    trashRootId: null,
    isPublished: false,
    isShared: false,
    share: null,
    encryption: null,
    documentRevision: 1,
    snippet: null,
    digest: null,
    tags: [],
    createdBy: null,
    updatedBy: null,
    ownerId: null,
    verification: null,
    visitedAt: null,
    notify: null,
    seq: 1,
    createdAt: EDITED_AT,
    updatedAt: EDITED_AT,
    ...page,
})

export const createMemoFolder = (folder: Partial<MemoPage> & Pick<MemoPage, 'id'>) =>
    createMemoPage({ kind: 'folder', documentRevision: null, ...folder })

export const createMemoPageMap = (...pages: readonly MemoPage[]) => new Map(pages.map((page) => [page.id, page]))
