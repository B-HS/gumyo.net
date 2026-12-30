import { describe, expect, test } from 'bun:test'
import {
    createDatabaseHref,
    createFileHref,
    createListHref,
    createPageHref,
    createThreadHref,
    getOpenedFileId,
    isSameView,
    parseMemoRoute,
} from '@shared/memo/lib/memo-route'

const parse = (address: string) => {
    const { pathname, searchParams } = new URL(address, 'https://memo.gumyo.net')
    return parseMemoRoute(pathname, searchParams)
}

const PLAIN = { viewId: null, rowId: null } as const

describe('parseMemoRoute', () => {
    test.each([
        ['/app', { type: 'home' }],
        ['/app/all', { type: 'list', view: { type: 'all' } }],
        ['/app/trash', { type: 'list', view: { type: 'trash' } }],
        ['/app/f/work', { type: 'list', view: { type: 'folder', folderId: 'work' } }],
        ['/app/p/plan', { type: 'page', pageId: 'plan', view: null, history: null, ...PLAIN }],
        ['/app/p/plan?in=all', { type: 'page', pageId: 'plan', view: { type: 'all' }, history: null, ...PLAIN }],
        ['/app/p/plan?in=archive', { type: 'page', pageId: 'plan', view: { type: 'archive' }, history: null, ...PLAIN }],
        ['/app/p/plan?in=all&history=', { type: 'page', pageId: 'plan', view: { type: 'all' }, history: '', ...PLAIN }],
        ['/app/p/plan?in=all&history=v1', { type: 'page', pageId: 'plan', view: { type: 'all' }, history: 'v1', ...PLAIN }],
        ['/app/p/plan?in=all&history=a%2Fb', { type: 'page', pageId: 'plan', view: { type: 'all' }, history: '', ...PLAIN }],
        ['/app/archive', { type: 'list', view: { type: 'archive' } }],
        ['/app/p/plan?in=work', { type: 'page', pageId: 'plan', view: { type: 'folder', folderId: 'work' }, history: null, ...PLAIN }],
        ['/app/p/plan?in=inbox', { type: 'page', pageId: 'plan', view: null, history: null, ...PLAIN }],
        ['/app/inbox', { type: 'home' }],
        ['/app/p/plan?in=a%2Fb', { type: 'page', pageId: 'plan', view: null, history: null, ...PLAIN }],
    ] as const)('%s 를 읽는다', (address, route) => {
        expect(parse(address)).toEqual(route)
    })

    test.each(['/', '/application', '/app/', '/app/unknown', '/app/f', '/app/f/', '/app/p/a/b', '/app/f/a%20b', '/app/x/a'])(
        '%s 는 없는 주소다',
        (address) => {
            expect(parse(address)).toBeNull()
        },
    )
})

test('데이터베이스의 주소는 보기와 옆에 연 행을 담는다', () => {
    expect(createDatabaseHref('tasks')).toBe('/app/p/tasks')
    expect(parse(createDatabaseHref('tasks', 'by-day', 'row-1'))).toEqual({
        type: 'page',
        pageId: 'tasks',
        view: null,
        history: null,
        viewId: 'by-day',
        rowId: 'row-1',
    })
})

test('만든 주소를 다시 읽으면 같은 화면이다', () => {
    const view = { type: 'folder', folderId: 'work' } as const

    expect(parse(createListHref(view))).toEqual({ type: 'list', view })
    expect(parse(createPageHref('plan', view))).toEqual({ type: 'page', pageId: 'plan', view, history: null, ...PLAIN })
    expect(isSameView(view, { type: 'folder', folderId: 'work' })).toBe(true)
    expect(isSameView(view, { type: 'all' })).toBe(false)
})

test('메모의 주소는 hub 가 백링크를 찾는 모양으로 시작한다', () => {
    expect(createPageHref('0199-abc', { type: 'all' })).toStartWith('/app/p/0199-abc')
})

describe('lists of tags', () => {
    const view = { type: 'tags', names: ['일/회의', 'a b'], excluded: ['끝'], isAny: true } as const

    test('an address keeps the tags and how they are combined', () => {
        const [pathname = '', search] = createListHref(view).split('?')
        expect(parseMemoRoute(pathname, new URLSearchParams(search))).toEqual({ type: 'list', view: { ...view, names: [...view.names] } })
        const [page = '', pageSearch] = createPageHref('plan', view).split('?')
        expect(parseMemoRoute(page, new URLSearchParams(pageSearch))).toMatchObject({
            type: 'page',
            pageId: 'plan',
            view: { names: ['일/회의', 'a b'] },
        })
        expect(createListHref({ type: 'tags', names: [], excluded: [], isAny: false })).toBe('/app/tags')
    })
})

describe('첨부 모아 보기의 주소', () => {
    test('종류를 담고, 거기서 연 메모도 첨부로 돌아간다', () => {
        const view = { type: 'files', kind: 'image' } as const

        expect(createListHref(view)).toBe('/app/files?kind=image')
        expect(createListHref({ type: 'files', kind: null })).toBe('/app/files')
        expect(parse('/app/files?kind=image')).toEqual({ type: 'list', view })
        expect(parse(createPageHref('plan', view))).toEqual({ type: 'page', pageId: 'plan', view, history: null, ...PLAIN })
    })

    test('메모를 그 파일이 있는 자리에서 연다', () => {
        const address = createFileHref('plan', { type: 'files', kind: null }, 'photo')

        expect(address).toBe('/app/p/plan?in=files&file=photo')
        expect(getOpenedFileId(new URLSearchParams(address.split('?')[1]))).toBe('photo')
        expect(getOpenedFileId(new URLSearchParams('file=a%2Fb'))).toBeNull()
    })
})

test('목록을 말하지 않는 주소를 만든다', () => {
    expect(createPageHref('plan', null)).toBe('/app/p/plan')
    expect(createThreadHref('plan', null, 't-1')).toBe('/app/p/plan?thread=t-1')
    expect(createThreadHref('plan', { type: 'all' }, 't-1')).toBe('/app/p/plan?in=all&thread=t-1')
})
