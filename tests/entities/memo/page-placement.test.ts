import { describe, expect, test } from 'bun:test'
import { canGoInto, findSpot, placeBeside } from '@entities/memo/page/page-placement'
import { createMemoFolder, createMemoPage } from '@tests/support/create-memo-page'

const PAGES = [
    createMemoFolder({ id: 'notes', systemName: 'notes', position: 'a0' }),
    createMemoFolder({ id: 'work', position: 'a1' }),
    createMemoFolder({ id: 'web', parentId: 'work', position: 'a0' }),
    createMemoFolder({ id: 'home', position: 'a2' }),
    createMemoPage({ id: 'plan', parentId: 'work', position: 'a1' }),
]
const pages = new Map(PAGES.map((page) => [page.id, page]))
const get = (id: string) => pages.get(id) ?? createMemoPage({ id })

describe('폴더에 넣기', () => {
    test.each([
        ['plan', 'home', true],
        ['plan', null, false],
        ['work', 'web', false],
        ['work', 'work', false],
        ['work', null, true],
        ['notes', 'home', false],
        ['home', 'plan', false],
    ])('%s 를 %s 에 넣을 수 있는지: %s', (id, folderId, expected) => {
        expect(canGoInto(pages, get(id), folderId)).toBe(expected)
    })
})

describe('폴더의 옆에 두기', () => {
    test('두 폴더의 사이에 자리를 만든다', () => {
        const placement = placeBeside(pages, get('home'), get('work'), 'before')
        expect(placement?.parentId).toBeNull()
        expect((placement?.position ?? '') > 'a0' && (placement?.position ?? 'z') < 'a1').toBe(true)
    })

    test('다른 폴더의 안으로도 간다', () => {
        expect(placeBeside(pages, get('home'), get('web'), 'after')).toMatchObject({ parentId: 'work' })
    })

    test('메모와 기본 폴더는 옆에 둘 수 없고, 스스로의 안으로도 갈 수 없다', () => {
        expect(placeBeside(pages, get('plan'), get('home'), 'before')).toBeNull()
        expect(placeBeside(pages, get('notes'), get('home'), 'before')).toBeNull()
        expect(placeBeside(pages, get('work'), get('web'), 'before')).toBeNull()
    })
})

test('줄의 위와 아래 끝은 옆이고 가운데는 안이다', () => {
    expect([0.1, 0.5, 0.9].map((ratio) => findSpot(ratio, true, true))).toEqual(['before', 'inside', 'after'])
    expect([0.1, 0.9].map((ratio) => findSpot(ratio, true, false))).toEqual(['before', 'after'])
    expect(findSpot(0.1, false, true)).toBe('inside')
    expect(findSpot(0.1, false, false)).toBeNull()
})
