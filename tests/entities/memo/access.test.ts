import { describe, expect, test } from 'bun:test'
import { canEdit, canLeavePlace, canTakePages, findNewlyShared, getRole } from '@entities/memo/access/page-rights'
import type { MemoRole } from '@entities/memo/access/access.schema'
import { listPartsOf, takeReceived } from '@entities/memo/access/take-received'
import type { ReceivedSpace } from '@entities/memo/sync/memo.api'
import { createMemoFolder, createMemoPage, createMemoPageMap } from '@tests/support/create-memo-page'
import { createMemoSource, createMemoView } from '@tests/support/create-memo-source'

const OWNER = { id: 'u1', name: '김서연', image: null }
const shareAs = (role: MemoRole, spaceId = 'space-1') => ({ spaceId, owner: OWNER, role })

const createReceived = (changes: Partial<ReceivedSpace>): ReceivedSpace => ({
    spaceId: 'space-1',
    owner: OWNER,
    isReset: false,
    pages: [],
    roles: {},
    values: {},
    sources: [],
    views: [],
    removed: [],
    ...changes,
})

const take = (pages: ReturnType<typeof createMemoPageMap>, received: readonly ReceivedSpace[], leftSpaceIds: readonly string[] = []) =>
    takeReceived(pages, { received, leftSpaceIds })

describe('할 수 있는 일', () => {
    test('내 메모의 주인은 나다', () => {
        expect(getRole(createMemoPage({ id: 'own' }))).toBe('owner')
    })

    test('행만 고치는 사람은 행을 통째로 고치지만 데이터베이스와 폴더는 고치지 못한다', () => {
        const share = shareAs('content_editor')
        const database = createMemoPage({ id: 'db', kind: 'database', share })
        const folder = createMemoFolder({ id: 'folder', share })
        expect(canEdit(createMemoPage({ id: 'row', sourceId: 'source', share }))).toBe(true)
        expect(canEdit(database)).toBe(false)
        expect(canTakePages(database)).toBe(true)
        expect(canTakePages(folder)).toBe(false)
    })

    test('초대받은 페이지 자체는 옮기거나 지울 수 없고, 그 안의 것은 할 수 있다', () => {
        const folder = createMemoFolder({ id: 'folder', share: shareAs('editor') })
        const inside = createMemoPage({ id: 'inside', parentId: 'folder', share: shareAs('editor') })
        const seen = createMemoPage({ id: 'seen', parentId: 'folder', share: shareAs('viewer') })
        const pages = createMemoPageMap(folder, inside, seen)
        expect(canLeavePlace(pages, folder)).toBe(false)
        expect(canLeavePlace(pages, inside)).toBe(true)
        expect(canLeavePlace(pages, seen)).toBe(false)
    })
})

describe('함께 보는 폴더로 옮기기', () => {
    const team = createMemoFolder({ id: 'team', isShared: true })
    const below = createMemoFolder({ id: 'below', parentId: 'team' })
    const plan = createMemoPage({ id: 'plan' })
    const known = createMemoPage({ id: 'known', parentId: 'team' })
    const pages = createMemoPageMap(team, below, plan, known, createMemoFolder({ id: 'home' }))

    test('위의 어디든 공유되어 있으면 알린다', () => {
        expect(findNewlyShared(pages, plan, 'below')?.id).toBe('below')
        expect(findNewlyShared(pages, plan, 'home')).toBeNull()
        expect(findNewlyShared(pages, plan, null)).toBeNull()
    })

    test('이미 그 사람들이 보고 있으면 묻지 않는다', () => {
        expect(findNewlyShared(pages, known, 'below')).toBeNull()
    })
})

describe('받은 공간', () => {
    const own = createMemoPage({ id: 'own' })
    const old = createMemoFolder({ id: 'old', share: shareAs('viewer') })
    const oldBelow = createMemoPage({ id: 'old-below', parentId: 'old', share: shareAs('viewer') })
    const other = createMemoPage({ id: 'other', share: shareAs('viewer', 'space-2') })
    const pages = createMemoPageMap(own, old, oldBelow, other)

    test('주인과 역할을 붙이고 주인의 태그는 버린다', () => {
        const page = createMemoPage({ id: 'new', tags: ['여행'] })
        const taken = take(pages, [createReceived({ pages: [page], roles: { new: 'editor' }, values: { new: { cost: { number: 3 } } } })])
        expect(taken.pages).toEqual([{ ...page, tags: [], values: { cost: { number: 3 } }, share: shareAs('editor') }])
        expect(taken.deletedPageIds).toEqual([])
    })

    test('처음부터 다시 받으면 빠진 것을 그 공간에서만 지운다', () => {
        const taken = take(pages, [createReceived({ isReset: true, pages: [old], roles: { old: 'editor' } })])
        expect(taken.deletedPageIds).toEqual(['old-below'])
    })

    test('주인이 지운 페이지는 아래에 있는 것까지 지운다', () => {
        expect(take(pages, [createReceived({ removed: ['old'] })]).deletedPageIds.toSorted()).toEqual(['old', 'old-below'])
    })

    test('더는 볼 수 없는 공간은 모두 지운다', () => {
        expect(take(pages, [], ['space-2']).deletedPageIds).toEqual(['other'])
    })

    test('없어진 데이터베이스의 소스와 보기를 함께 찾는다', () => {
        const source = createMemoSource({ id: 'source', databaseId: 'db' })
        const view = createMemoView({ id: 'view', pageId: 'db', sourceId: 'source' })
        const parts = { sources: new Map([[source.id, source]]), views: new Map([[view.id, view]]) }
        expect(listPartsOf(parts, ['db'])).toEqual({ sourceIds: ['source'], viewIds: ['view'] })
        expect(listPartsOf(parts, ['own'])).toEqual({ sourceIds: [], viewIds: [] })
    })
})
