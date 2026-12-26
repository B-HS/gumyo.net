import { describe, expect, test } from 'bun:test'
import { createTranslator } from 'next-intl'
import { FOLDER_LIMIT, type FolderDetail, type FolderItem } from '@entities/rbms/folder/folder.schema'
import type { TableSnapshot } from '@entities/rbms/table-snapshot/table-snapshot.schema'
import en from '@shared/rbms/messages/en.json'
import ja from '@shared/rbms/messages/ja.json'
import ko from '@shared/rbms/messages/ko.json'
import {
    appendFolderItems,
    countFolderDraftChanges,
    describeFolderDraftChanges,
    moveFolderItem,
    summariseFolderConflict,
    toFolderDraft,
    toReplaceItems,
} from '@widgets/rbms/folder/folder-draft'
import { pickLevelLabels } from '@widgets/rbms/folder/pick-level-labels'

const createMd5 = (seed: number) => seed.toString(16).padStart(32, '0')

const createItem = (seed: number, overrides: Partial<FolderItem> = {}): FolderItem => ({
    md5: createMd5(seed),
    sha256: '',
    title: `곡 ${seed}`,
    artist: `작곡 ${seed}`,
    note: '',
    ...overrides,
})

const createFolder = (items: FolderItem[], overrides: Partial<FolderDetail> = {}): FolderDetail => ({
    id: 'uf_000000000000000000000000000001',
    name: '연습',
    description: '',
    is_public: false,
    position: 0,
    item_count: items.length,
    updated_at: 1000,
    items,
    ...overrides,
})

const listMd5s = (items: FolderItem[]) => items.map(({ md5 }) => md5)

describe('변경 세기', () => {
    test('추가, 빼기, 순서, 메모, 이름을 따로 세고 언어마다 적는다', () => {
        const base = toFolderDraft(createFolder([createItem(1), createItem(2), createItem(3)]))
        const draft = { ...base, name: '새 이름', items: [createItem(3), createItem(1, { note: '느림' }), createItem(4)] }
        const changes = countFolderDraftChanges(base, draft)
        const texts = (
            [
                ['ko', ko],
                ['ja', ja],
                ['en', en],
            ] as const
        ).map(([locale, messages]) => describeFolderDraftChanges(changes, createTranslator({ locale, messages, namespace: 'browse.folder.changes' })))

        expect(countFolderDraftChanges(base, { ...base }).total).toBe(0)
        expect(changes).toMatchObject({ added: 1, removed: 1, notes: 1, isReordered: true, isRenamed: true, isDescriptionChanged: false, total: 5 })
        expect(texts).toEqual([
            '추가 1 · 빼기 1 · 순서 · 메모 1 · 이름',
            '追加 1 · 削除 1 · 順序 · メモ 1 · 名前',
            'Added 1 · Removed 1 · Order · Notes 1 · Name',
        ])
    })

    test('곡이 빠져도 남은 곡의 차례가 같으면 순서 변경이 아니다', () => {
        const base = toFolderDraft(createFolder([createItem(1), createItem(2), createItem(3)]))
        const changes = countFolderDraftChanges(base, { ...base, items: [createItem(1), createItem(3)] })

        expect([changes.isReordered, changes.total]).toEqual([false, 1])
    })
})

test('곡을 위, 아래, 맨 위, 맨 아래로 옮기고 끝에서는 그대로 둔다', () => {
    const items = [1, 2, 3, 4].map((seed) => createItem(seed))

    expect(listMd5s(moveFolderItem(items, 2, 'up'))).toEqual([1, 3, 2, 4].map(createMd5))
    expect(listMd5s(moveFolderItem(items, 1, 'down'))).toEqual([1, 3, 2, 4].map(createMd5))
    expect(listMd5s(moveFolderItem(items, 3, 'top'))).toEqual([4, 1, 2, 3].map(createMd5))
    expect(listMd5s(moveFolderItem(items, 0, 'bottom'))).toEqual([2, 3, 4, 1].map(createMd5))
    expect(moveFolderItem(items, 0, 'up')).toBe(items)
    expect(moveFolderItem(items, 3, 'down')).toBe(items)
})

test('이미 든 곡과 겹치는 곡은 건너뛰고 폴더의 한도에서 멈춘다', () => {
    const result = appendFolderItems([createItem(1)], [createItem(1), createItem(2), createItem(2)])
    const almostFull = Array.from({ length: FOLDER_LIMIT.ITEMS_PER_FOLDER - 1 }, (_, index) => createItem(index + 1))
    const filled = appendFolderItems(almostFull, [createItem(900_000), createItem(900_001)])

    expect([result.added, result.skipped, listMd5s(result.items)]).toEqual([1, 2, [1, 2].map(createMd5)])
    expect([filled.added, filled.items.length]).toEqual([1, FOLDER_LIMIT.ITEMS_PER_FOLDER])
})

test('저장된 곡은 md5 와 메모만, 새 곡은 글자와 올바른 sha256 을 함께 보낸다', () => {
    const base = toFolderDraft(createFolder([createItem(1)]))
    const sha256 = 'a'.repeat(64)
    const items = [createItem(1, { note: '메모' }), createItem(2, { sha256: 'xyz' }), createItem(3, { sha256 })]

    expect(toReplaceItems(base, { ...base, items })).toEqual([
        { md5: createMd5(1), note: '메모' },
        { md5: createMd5(2), title: '곡 2', artist: '작곡 2', note: '' },
        { md5: createMd5(3), sha256, title: '곡 3', artist: '작곡 3', note: '' },
    ])
})

test('충돌하면 서버와 화면에만 있는 곡, 순서, 이름의 차이를 알린다', () => {
    const draft = toFolderDraft(createFolder([createItem(1), createItem(2), createItem(5)]))
    const server = createFolder([createItem(2), createItem(1), createItem(3)], { name: '다른 이름', updated_at: 2000 })

    expect(summariseFolderConflict(draft, server)).toEqual({
        serverName: '다른 이름',
        serverItemCount: 3,
        serverUpdatedAt: 2000,
        onlyMine: 1,
        onlyServer: 1,
        isOrderDifferent: true,
        isNameDifferent: true,
        isDescriptionDifferent: false,
    })
})

test('표에 없는 곡도 찾아본 것으로 남긴다', () => {
    const entry = { md5: createMd5(1), level: '12', title: '', artist: '', url: '', url_diff: '', name_diff: '' }
    const table: TableSnapshot = {
        table: {
            id: 'insane1',
            name: '표',
            symbol: '★',
            entry_count: 1,
            level_count: 1,
            last_update: '',
            levels: [{ level: '12', count: 1 }],
            standard_paths: { page: '', header: '', data: '' },
            source: null,
        },
        levels: [{ level: '12', entries: [entry] }],
    }

    expect(pickLevelLabels([createItem(1), createItem(2)], table)).toEqual({ [createMd5(1)]: '★12', [createMd5(2)]: null })
})
