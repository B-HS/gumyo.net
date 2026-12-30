import { describe, expect, test } from 'bun:test'
import { applyOperations } from '@entities/memo/sync/apply-operations'
import type { MemoOperation } from '@entities/memo/sync/operation.type'
import { createMemoFolder, createMemoPage, createMemoPageMap } from '@tests/support/create-memo-page'

const CHANGED_AT = '2026-12-29T09:00:00.000Z'

const pages = createMemoPageMap(
    createMemoFolder({ id: 'notes', systemName: 'notes' }),
    createMemoFolder({ id: 'work' }),
    createMemoPage({ id: 'plan', parentId: 'work', title: '계획' }),
    createMemoPage({ id: 'detail', parentId: 'plan' }),
)

const apply = (...operations: readonly MemoOperation[]) =>
    applyOperations(
        pages,
        operations.map((operation, order) => ({ id: `${order}`, order, changedAt: CHANGED_AT, operation })),
        undefined,
        'user-1',
    )

describe('applyOperations', () => {
    test('returns the same pages without a change', () => {
        expect(apply()).toBe(pages)
        expect(apply({ type: 'page.trash', pageId: 'unknown' })).toBe(pages)
    })

    test('adds a new page and changes it afterwards', () => {
        const changed = apply(
            { type: 'page.create', page: { id: 'new', kind: 'page', parentId: 'work', position: 'a5', title: '' } },
            { type: 'page.update', pageId: 'new', changes: { title: '새 제목' } },
        )

        expect(changed.get('new')).toMatchObject({ parentId: 'work', title: '새 제목', updatedAt: CHANGED_AT })
    })

    test('counts a new title as an edit, but not a pin or a move', () => {
        const { updatedAt } = createMemoPage({ id: 'plan' })

        expect(apply({ type: 'page.update', pageId: 'plan', changes: { title: '다른 제목' } }).get('plan')?.updatedAt).toBe(CHANGED_AT)
        expect(apply({ type: 'page.update', pageId: 'plan', changes: { isPinned: true } }).get('plan')?.updatedAt).toBe(updatedAt)
        expect(apply({ type: 'page.move', pageId: 'plan', parentId: 'notes', position: 'a0' }).get('plan')).toMatchObject({
            parentId: 'notes',
            updatedAt,
        })
    })

    test('knows who has made and changed a page', () => {
        const changed = apply(
            { type: 'page.create', page: { id: 'new', kind: 'page', parentId: 'work', position: 'a5', title: '' } },
            { type: 'value.set', pageId: 'plan', values: { note: { text: '새 값' } } },
            { type: 'page.update', pageId: 'detail', changes: { isPinned: true } },
        )

        expect(changed.get('new')).toMatchObject({ createdBy: 'user-1', updatedBy: 'user-1' })
        expect(changed.get('plan')).toMatchObject({ createdBy: null, updatedBy: 'user-1', updatedAt: CHANGED_AT })
        expect(changed.get('detail')?.updatedBy).toBeNull()
    })

    test('takes everything below into the trash and brings it back', () => {
        const trashed = apply({ type: 'page.trash', pageId: 'work' })
        expect(['work', 'plan', 'detail'].map((id) => trashed.get(id)?.trashRootId)).toEqual(['work', 'work', 'work'])
        expect(trashed.get('notes')?.trashedAt).toBeNull()

        const restored = apply({ type: 'page.trash', pageId: 'work' }, { type: 'page.restore', pageId: 'work' })
        expect([...restored.values()].every(({ trashedAt, trashRootId }) => trashedAt === null && trashRootId === null)).toBe(true)
    })

    test('leaves in the trash what was deleted on its own before', () => {
        const restored = apply(
            { type: 'page.trash', pageId: 'plan' },
            { type: 'page.trash', pageId: 'work' },
            { type: 'page.restore', pageId: 'work' },
        )

        expect(restored.get('work')?.trashedAt).toBeNull()
        expect(restored.get('plan')?.trashRootId).toBe('plan')
    })

    test('restores to the default folder when the old one is in the trash', () => {
        const restored = apply(
            { type: 'page.trash', pageId: 'plan' },
            { type: 'page.trash', pageId: 'work' },
            { type: 'page.restore', pageId: 'plan' },
        )

        expect(restored.get('plan')).toMatchObject({ parentId: 'notes', trashedAt: null })
        expect(restored.get('detail')).toMatchObject({ parentId: 'plan', trashedAt: null })
    })

    test('archives everything below, and takes out only what went there together', () => {
        const archived = apply({ type: 'page.archive', pageId: 'work' })
        expect(['work', 'plan', 'detail'].map((id) => archived.get(id)?.archivedAt)).toEqual([CHANGED_AT, CHANGED_AT, CHANGED_AT])
        expect(archived.get('notes')?.archivedAt).toBeNull()

        const inTrash = apply({ type: 'page.trash', pageId: 'plan' }, { type: 'page.archive', pageId: 'work' })
        expect(inTrash.get('plan')?.archivedAt).toBeNull()

        const taken = apply({ type: 'page.archive', pageId: 'work' }, { type: 'page.unarchive', pageId: 'work' })
        expect([...taken.values()].every(({ archivedAt }) => archivedAt === null)).toBe(true)
    })
})
