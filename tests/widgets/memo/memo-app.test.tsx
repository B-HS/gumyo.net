import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import * as sonner from 'sonner'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { SetLocaleContext } from '@shared/i18n/use-set-locale'
import memoKo from '@shared/memo/messages/ko.json'
import { createMemoFolder, createMemoPage } from '@tests/support/create-memo-page'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeMemoHub } from '@tests/support/fake-memo-hub'
import { mockMemoNavigation } from '@tests/support/memo-navigation'
import { mockNextIntl } from '@tests/support/next-intl'

type ToastOptions = { action: { label: string; onClick: () => void } }

const USER = { id: 'user-1', name: '김하늘', email: 'sky@example.com', role: 'admin' }
const WIDE_SCREEN_PX = 1440
const NOW = new Date().toISOString()

const showToast = Object.assign(mock<(message: string, options?: ToastOptions) => void>(), { success: mock(), error: mock() })
const signOut = mock(async () => ({ error: null }))

mock.module('sonner', () => ({ ...sonner, toast: showToast }))
mock.module('@entities/auth/auth-client', () => ({
    authClient: { signOut, getSession: async () => ({ data: { user: USER, permissions: {} }, error: null }) },
}))
mockMemoNavigation()
mockNextIntl(memoKo)

const { MemoApp } = await import('@widgets/memo/memo-app/memo-app.client')

const PAGES = [
    createMemoFolder({ id: 'notes', systemName: 'notes', title: '메모', position: 'a0' }),
    createMemoFolder({ id: 'work', title: '업무', position: 'a1' }),
    createMemoFolder({ id: 'server', title: '서버', parentId: 'work', position: 'a0' }),
    createMemoPage({ id: 'weekly', title: '주간 회의록', parentId: 'work', snippet: '이번 주에 끝낼 것', updatedAt: NOW, tags: ['회의', '업무'] }),
    createMemoPage({ id: 'deploy', title: '배포 순서', parentId: 'server', isPinned: true, tags: ['업무'], updatedAt: '2026-01-02T00:00:00.000Z' }),
    createMemoPage({ id: 'shopping', title: '장보기', parentId: 'notes', updatedAt: NOW }),
]
const BODIES = {
    weekly: [{ type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: '할 일' }] }],
}

const list = () => screen.getByRole('region', { name: '메모 목록' })
const body = () => screen.getByRole('region', { name: '메모 본문' })
const listTitles = () =>
    within(list())
        .queryAllByRole('link')
        .flatMap((link) => (link.closest('[data-slot=memo-list-row]') ? [link.querySelector('.font-medium')?.textContent] : []))
const press = (element: HTMLElement) => act(async () => fireEvent.click(element))
const openMenu = async (element: HTMLElement) => {
    await act(async () => fireEvent.contextMenu(element))
    return screen.findByRole('menu')
}
const choose = async (element: HTMLElement, name: string) => press(within(await openMenu(element)).getByRole('menuitem', { name }))
const folderRow = (name: RegExp) => within(screen.getAllByRole('tree')[0]).getByRole('treeitem', { name })

const start = async (path = '/app', pages = PAGES) => {
    window.history.replaceState(null, '', path)
    const hub = setUpFakeMemoHub({ pages, bodies: BODIES })
    const Wrapper = createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } }))
    render(
        <Wrapper>
            <SetLocaleContext value={() => undefined}>
                <TooltipProvider>
                    <MemoApp user={USER} renderedAddress={path} defaultCollapsed={false} />
                </TooltipProvider>
            </SetLocaleContext>
        </Wrapper>,
    )
    await waitFor(() => expect(hub.calls.some(({ path: called }) => called.startsWith('/api/memo/changes'))).toBe(true))
    return hub
}

beforeEach(() => {
    window.innerWidth = WIDE_SCREEN_PX
    window.localStorage.clear()
    showToast.mockClear()
    showToast.error.mockClear()
})

afterEach(() => {
    cleanup()
    mock.restore()
})

describe('목록', () => {
    test('고정한 메모를 먼저, 나머지를 고친 날짜로 묶어 보인다', async () => {
        await start()
        await waitFor(() => expect(listTitles()).toEqual(['배포 순서', '주간 회의록', '장보기']))

        expect(
            within(list())
                .getAllByRole('heading', { level: 3 })
                .map(({ textContent }) => textContent),
        ).toEqual(['고정', '오늘'])
        expect(within(list()).getByText('메모 3개')).toBeDefined()
    })

    test('폴더를 누르면 주소가 바뀌고 하위 폴더의 메모까지 보인다', async () => {
        await start()
        await waitFor(() => expect(listTitles()).toHaveLength(3))
        await press(folderRow(/업무/))

        expect(window.location.pathname).toBe('/app/f/work')
        expect(within(list()).getByRole('heading', { name: '업무' })).toBeDefined()
        expect(listTitles()).toEqual(['배포 순서', '주간 회의록'])
    })

    test('없는 폴더의 주소로 열면 그렇다고 알린다', async () => {
        await start('/app/f/unknown')

        expect(await within(list()).findByText('폴더를 찾을 수 없습니다')).toBeDefined()
        expect(within(list()).queryByRole('button', { name: '새 메모' })).toBeNull()
    })
})

describe('메모', () => {
    test('누르면 본문을 받아 보인다', async () => {
        await start('/app/f/work')
        await waitFor(() => expect(listTitles()).toHaveLength(2))
        await press(within(list()).getByRole('link', { name: /주간 회의록/ }))

        expect(window.location.pathname + window.location.search).toBe('/app/p/weekly?in=work')
        expect(await within(body()).findByRole('heading', { name: '할 일' })).toBeDefined()
        expect(document.title).toBe('주간 회의록 | Memo')
    })

    test('새 메모는 지금 폴더에 생기고, 적은 제목이 hub 로 간다', async () => {
        const hub = await start('/app/f/work')
        await waitFor(() => expect(listTitles()).toHaveLength(2))
        await press(within(list()).getByRole('button', { name: '새 메모' }))

        const field = within(body()).getByRole<HTMLTextAreaElement>('textbox', { name: '제목' })
        expect(document.activeElement).toBe(field)
        await act(async () => fireEvent.change(field, { target: { value: '견적 비교' } }))
        await act(async () => fireEvent.blur(field))

        expect(listTitles()).toContain('견적 비교')
        await waitFor(() => expect(hub.sent.map(({ type }) => type)).toEqual(['page.create', 'page.update']))
        const [created] = hub.sent
        expect(created.type === 'page.create' && hub.getPage(created.page.id)).toMatchObject({ parentId: 'work', title: '견적 비교' })
    })

    test('지우면 묻지 않고 휴지통으로 옮기고, 알림에서 되돌린다', async () => {
        const hub = await start()
        await waitFor(() => expect(listTitles()).toHaveLength(3))
        await choose(within(list()).getByRole('link', { name: /장보기/ }), '지우기')

        expect(listTitles()).not.toContain('장보기')
        const [message, options] = showToast.mock.calls[0] ?? []
        expect(message).toBe('메모를 휴지통으로 옮겼습니다')
        await act(async () => options?.action.onClick())
        expect(listTitles()).toContain('장보기')
        await waitFor(() => expect(hub.sent.map(({ type }) => type)).toEqual(['page.trash', 'page.restore']))
    })

    test('폴더를 골라 옮긴다', async () => {
        const hub = await start()
        await waitFor(() => expect(listTitles()).toHaveLength(3))
        await choose(within(list()).getByRole('link', { name: /장보기/ }), '옮기기')

        const dialog = await screen.findByRole('dialog', { name: '메모 옮기기' })
        expect(within(dialog).getByRole('treeitem', { name: '메모' }).getAttribute('aria-disabled')).toBe('true')
        await press(within(dialog).getByRole('treeitem', { name: '서버' }))
        await press(within(dialog).getByRole('button', { name: '옮기기' }))
        await waitFor(() => expect(hub.getPage('shopping')?.parentId).toBe('server'))
    })

    test('연결이 끊겨도 바꾼 것이 보이고, 다시 이어지면 보낸다', async () => {
        const hub = await start()
        await waitFor(() => expect(listTitles()).toHaveLength(3))
        hub.setOffline(true)
        await choose(within(list()).getByRole('link', { name: /장보기/ }), '고정')

        expect(await within(list()).findByText(/오프라인 · 보내지 못한 변경 1개/)).toBeDefined()
        expect(listTitles().slice(0, 2)).toContain('장보기')

        hub.setOffline(false)
        await act(async () => window.dispatchEvent(new Event('online')))
        await waitFor(() => expect(hub.getPage('shopping')?.isPinned).toBe(true))
    })
})

describe('폴더', () => {
    test('하위 폴더를 만들면 부모를 펼치고 새 폴더를 연다', async () => {
        const hub = await start()
        await waitFor(() => expect(listTitles()).toHaveLength(3))
        await choose(folderRow(/업무/), '하위 폴더 만들기')

        const dialog = await screen.findByRole('dialog', { name: '새 폴더' })
        await act(async () => fireEvent.change(within(dialog).getByRole('textbox', { name: '폴더 이름' }), { target: { value: '회의' } }))
        await press(within(dialog).getByRole('button', { name: '만들기' }))

        await waitFor(() => expect(folderRow(/회의/).getAttribute('aria-level')).toBe('2'))
        expect(folderRow(/회의/).getAttribute('aria-selected')).toBe('true')
        await waitFor(() => expect(hub.sent).toHaveLength(1))
    })

    test('기본 폴더는 이름을 바꾸거나 옮기거나 지울 수 없다', async () => {
        await start()
        await waitFor(() => expect(listTitles()).toHaveLength(3))
        const menu = await openMenu(folderRow(/^메모/))

        expect(
            within(menu)
                .getAllByRole('menuitem')
                .map(({ textContent }) => textContent),
        ).toEqual(['하위 폴더 만들기', '안에 새 데이터베이스', '즐겨찾기에 넣기', '이 기기에 두기', '내보내기'])
    })

    test('화살표로 펼치고 안으로 들어간다', async () => {
        await start()
        await waitFor(() => expect(listTitles()).toHaveLength(3))
        const work = folderRow(/업무/)
        act(() => work.focus())
        await act(async () => fireEvent.keyDown(work, { key: 'ArrowRight' }))
        await act(async () => fireEvent.keyDown(folderRow(/업무/), { key: 'ArrowRight' }))

        expect(document.activeElement?.textContent).toContain('서버')
    })
})

test('휴지통에서 메모를 되돌린다', async () => {
    const hub = await start()
    await waitFor(() => expect(listTitles()).toHaveLength(3))
    await choose(folderRow(/업무/), '지우기')
    act(() => window.history.pushState(null, '', '/app/trash'))

    const row = (await within(list()).findByText('업무')).closest('li')
    expect(row?.textContent).toContain('메모 2개')
    await choose(row as HTMLElement, '되돌리기')
    await waitFor(() => expect(hub.getPage('weekly')?.trashedAt).toBeNull())
    expect(within(list()).getByText('휴지통이 비어 있습니다')).toBeDefined()
})

describe('로그아웃', () => {
    const askToSignOut = async () => {
        const trigger = screen.getAllByRole('button', { name: '김하늘 계정 메뉴' })[0]
        await act(async () => fireEvent.keyDown(trigger, { key: 'Enter' }))
        await press(await screen.findByRole('menuitem', { name: '로그아웃' }))
    }

    test('보내지 못한 변경이 있으면 먼저 묻는다', async () => {
        const hub = await start()
        await waitFor(() => expect(listTitles()).toHaveLength(3))
        hub.setOffline(true)
        await choose(within(list()).getByRole('link', { name: /장보기/ }), '고정')
        await askToSignOut()

        const dialog = await screen.findByRole('alertdialog', { name: '보내지 못한 변경이 있습니다' })
        expect(dialog.textContent).toContain('변경 1개')
        expect(signOut).not.toHaveBeenCalled()
    })
})

test('다른 주소로 그린 화면을 받아도 지금 주소의 메모를 보인다', async () => {
    window.history.replaceState(null, '', '/app/p/weekly?in=work')
    setUpFakeMemoHub({ pages: PAGES, bodies: BODIES })
    const Wrapper = createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } }))
    const app = (
        <Wrapper>
            <SetLocaleContext value={() => undefined}>
                <TooltipProvider>
                    <MemoApp user={USER} renderedAddress='/app' defaultCollapsed={false} />
                </TooltipProvider>
            </SetLocaleContext>
        </Wrapper>
    )
    const container = document.createElement('div')
    document.body.append(container)
    container.innerHTML = renderToString(app)
    const onRecoverableError = mock()
    render(app, { container, hydrate: true, onRecoverableError })

    expect(await within(body()).findByRole('textbox', { name: '제목' })).toBeDefined()
    expect(container.querySelector('[data-slot=folder-screen]')?.classList.contains('hidden')).toBe(true)
    expect(onRecoverableError).not.toHaveBeenCalled()
    container.remove()
})

describe('찾기', () => {
    const openSearch = async () => {
        await act(async () => fireEvent.keyDown(window, { key: 'k', metaKey: true }))
        return screen.findByRole('combobox', { name: '찾기' })
    }
    const type = (input: HTMLElement, value: string) => act(async () => fireEvent.change(input, { target: { value } }))
    const listFound = () => screen.queryAllByRole('option').map((option) => option.querySelector('.font-medium')?.textContent ?? option.textContent)

    test('제목은 바로, 본문은 서버의 답이 오면 보이고 Enter 로 연다', async () => {
        const hub = await start()
        await waitFor(() => expect(listTitles()).toHaveLength(3))
        const input = await openSearch()
        expect(listFound().slice(0, 3)).toEqual(['주간 회의록', '장보기', '배포 순서'])

        await type(input, '할 일')
        await waitFor(() => expect(listFound()[0]).toBe('주간 회의록'))
        expect(hub.searches).toHaveLength(1)
        await act(async () => fireEvent.keyDown(input, { key: 'Enter' }))
        expect(`${window.location.pathname}${window.location.search}`).toBe('/app/p/weekly?in=work')
        expect(screen.queryByRole('combobox')).toBeNull()
    })

    test('낱말을 조건으로 바꾸고, 빼면 다시 낱말로 찾는다', async () => {
        const hub = await start()
        await waitFor(() => expect(listTitles()).toHaveLength(3))
        await type(await openSearch(), '지난주 #업무')
        expect(screen.getByText('7일 안에 고친')).toBeDefined()
        expect(listFound()[0]).toBe('주간 회의록')
        await waitFor(() => expect(hub.searches).toHaveLength(1))
        expect(hub.searches[0]).toMatchObject({ filter: { match: 'all', conditions: [{ field: 'editedAt' }, { field: 'tag', value: ['업무'] }] } })

        await waitFor(() => expect(screen.queryByText('본문에서 찾는 중') === null).toBe(true))

        await press(screen.getByRole('button', { name: '조건 빼기: 7일 안에 고친' }))
        expect(screen.queryByText('7일 안에 고친')).toBeNull()
    })

    test('연결이 끊기면 이 기기에서만 찾는다고 알리고, 찾은 말로 새 메모를 만든다', async () => {
        const hub = await start()
        await waitFor(() => expect(listTitles()).toHaveLength(3))
        hub.setOffline(true)
        const input = await openSearch()
        await type(input, '송년회')
        expect(await screen.findByText('이 기기에 있는 제목과 앞부분만 찾음')).toBeDefined()
        await press(screen.getByRole('option', { name: "'송년회' 로 새 메모 만들기" }))
        expect(listTitles()).toContain('송년회')
    })
})

describe('태그의 목록', () => {
    const filter = () => within(within(list()).getByRole('list', { name: '태그' }))

    test('누를 때마다 넣고, 빼고 보고, 놓는다', async () => {
        await start('/app/tags')
        await waitFor(() => expect(listTitles()).toEqual(['배포 순서', '주간 회의록']))
        await press(filter().getByRole('button', { name: '#회의' }))
        expect(listTitles()).toEqual(['주간 회의록'])
        await press(filter().getByRole('button', { name: '#회의' }))
        expect(listTitles()).toEqual(['배포 순서'])
        await press(filter().getByRole('button', { name: '빼고 보기: #회의' }))
        expect(window.location.search).toBe('')
    })

    test('여러 개를 고르면 모두와 하나라도를 바꾼다', async () => {
        await start('/app/tags?tag=회의&tag=업무')
        await waitFor(() => expect(listTitles()).toEqual(['주간 회의록']))
        await press(within(list()).getByRole('radio', { name: '하나라도 있는 것' }))
        expect(listTitles()).toEqual(['배포 순서', '주간 회의록'])
    })

    test('이름을 바꾸고 지우는 것은 hub 가 본문까지 한다', async () => {
        const hub = await start('/app/tags?tag=회의')
        const [row] = await screen.findAllByRole('link', { name: /^회의/ })
        await choose(row!, '이름 바꾸기')
        const input = await screen.findByRole('textbox', { name: '태그 이름' })
        await act(async () => fireEvent.change(input, { target: { value: '2026' } }))
        await press(screen.getByRole('button', { name: '바꾸기' }))
        expect(hub.tagChanges).toEqual([])
        await act(async () => fireEvent.change(input, { target: { value: '모임' } }))
        await press(screen.getByRole('button', { name: '바꾸기' }))
        await waitFor(() => expect(hub.tagChanges).toEqual([{ name: '모임' }]))

        await waitFor(() => expect(screen.queryByRole('dialog') === null).toBe(true))
        await choose((await screen.findAllByRole('link', { name: /^회의/ }))[0]!, '지우기')
        expect(await screen.findByText(/메모 2개의 본문에서/)).toBeDefined()
        await press(screen.getByRole('button', { name: '지우기' }))
        await waitFor(() => expect(hub.tagChanges.at(-1)).toEqual({ ids: ['id-회의'], isTrial: false }))
    })
})

test('Option N 으로 새 메모를 만든다', async () => {
    const hub = await start()
    await waitFor(() => expect(listTitles()).toHaveLength(3))
    await act(async () => fireEvent.keyDown(window, { key: 'Dead', code: 'KeyN', altKey: true }))
    expect(listTitles()).toHaveLength(4)
    await waitFor(() => expect(hub.sent).toHaveLength(1))
})

test('찾기 창에서 Option N 은 적은 말로 새 메모를 만든다', async () => {
    const hub = await start()
    await waitFor(() => expect(listTitles()).toHaveLength(3))
    await act(async () => fireEvent.keyDown(window, { key: 'k', code: 'KeyK', metaKey: true }))
    const input = await screen.findByRole('combobox', { name: '찾기' })
    await act(async () => fireEvent.change(input, { target: { value: '장보기' } }))
    await act(async () => fireEvent.keyDown(input, { key: 'Dead', code: 'KeyN', altKey: true }))
    await waitFor(() => expect(screen.queryByRole('dialog') === null).toBe(true))
    expect(listTitles()).toHaveLength(4)
    await waitFor(() => expect(hub.sent).toHaveLength(1))
    expect(hub.sent[0]).toMatchObject({ page: { title: '장보기' } })
})

describe('스마트 폴더', () => {
    const smartLink = (name: RegExp) => screen.findAllByRole('link', { name })
    const save = () => press(within(screen.getByRole('dialog')).getByRole('button', { name: '저장' }))

    test('찾은 조건을 저장하면 맞는 메모가 모인다', async () => {
        const hub = await start()
        await waitFor(() => expect(listTitles()).toHaveLength(3))
        await act(async () => fireEvent.keyDown(window, { key: 'k', code: 'KeyK', metaKey: true }))
        const input = await screen.findByRole('combobox', { name: '찾기' })
        await act(async () => fireEvent.change(input, { target: { value: '#업무' } }))
        await press(screen.getByRole('option', { name: '이 조건을 스마트 폴더로 저장' }))

        const name = await screen.findByRole('textbox', { name: '이름' })
        expect(within(screen.getByRole('dialog')).getByRole('status').textContent).toBe('맞는 메모 2개')
        await act(async () => fireEvent.change(name, { target: { value: '일' } }))
        await save()

        expect(await smartLink(/^일/)).not.toHaveLength(0)
        expect(listTitles()).toEqual(['배포 순서', '주간 회의록'])
        await waitFor(() => expect(hub.sent).toHaveLength(1))
        expect(hub.sent[0]).toMatchObject({
            type: 'page.create',
            page: { kind: 'smart_folder', title: '일', parentId: null, filter: { conditions: [{ field: 'tag', value: ['업무'] }] } },
        })
    })

    test('조건을 바꾸고, hub 만 아는 조건은 hub 에 묻는다', async () => {
        const smart = createMemoFolder({
            id: 'smart',
            kind: 'smart_folder',
            title: '고정한 것',
            filter: { match: 'all', conditions: [{ field: 'pinned', operator: 'is', value: true }] },
        })
        const hub = await start('/app/f/smart', [...PAGES, smart])
        await waitFor(() => expect(listTitles()).toEqual(['배포 순서']))
        expect(hub.searches).toEqual([])

        await choose((await smartLink(/^고정한 것/))[0]!, '이름과 조건 바꾸기')
        const field = await screen.findByRole('combobox', { name: '조건의 종류' })
        await act(async () => fireEvent.change(field, { target: { value: 'checklist' } }))
        expect(hub.searches).toEqual([])
        await save()
        await waitFor(() => expect(hub.searches).toHaveLength(1))
        expect(hub.searches[0]).toMatchObject({ filter: { conditions: [{ field: 'checklist', operator: 'is', value: 'unchecked' }] } })
        await waitFor(() => expect(listTitles()).toHaveLength(3))
    })
})

describe('정렬', () => {
    const openSort = async () => {
        const trigger = within(list()).getByRole('button', { name: '정렬' })
        await act(async () => trigger.focus())
        await act(async () => fireEvent.keyDown(trigger, { key: 'Enter' }))
        return screen.findByRole('menu')
    }

    test('폴더마다 따로 정하고 기본으로 되돌린다', async () => {
        const hub = await start('/app/f/work')
        await waitFor(() => expect(listTitles()).toEqual(['배포 순서', '주간 회의록']))
        await press(within(await openSort()).getByRole('menuitemradio', { name: '제목' }))
        await press(within(await openSort()).getByRole('menuitemradio', { name: '가나다 거꾸로' }))
        await waitFor(() => expect(hub.getPage('work')?.style).toEqual({ sort: { field: 'title', direction: 'desc' } }))
        expect(within(list()).getByRole('region', { name: '메모' })).toBeDefined()

        await press(within(await openSort()).getByRole('menuitem', { name: '기본 정렬로 되돌리기' }))
        await waitFor(() => expect(hub.getPage('work')?.style).toEqual({}))
    })

    test('모든 메모의 정렬은 설정에 남는다', async () => {
        const hub = await start()
        await waitFor(() => expect(listTitles()).toHaveLength(3))
        await press(within(await openSort()).getByRole('menuitemradio', { name: '제목' }))
        expect(listTitles()).toEqual(['배포 순서', '장보기', '주간 회의록'])
        await waitFor(() => expect(hub.settingsChanges).toEqual([{ defaultSort: 'title' }]))
    })
})

describe('빠른 메모', () => {
    test('다른 앱이 나눈 주소를 보이고, 적으면 hub 로 보낸다', async () => {
        const hub = await start('/app/quick?title=%EC%98%A4%EB%A6%84&text=https%3A%2F%2Fexample.com%2Fhills')
        const dialog = await screen.findByRole('dialog', { name: '빠른 메모' })
        expect(within(dialog).getByText('오름')).toBeDefined()
        expect(within(dialog).getByText('example.com/hills')).toBeDefined()
        expect(hub.quickNotes).toEqual([])

        await act(async () => fireEvent.change(within(dialog).getByRole('textbox', { name: '내용' }), { target: { value: '토요일에 볼 것' } }))
        await act(async () => fireEvent.click(within(dialog).getByRole('button', { name: '적어 두기' })))
        expect(hub.quickNotes).toMatchObject([{ text: '토요일에 볼 것', url: 'https://example.com/hills', title: '오름' }])
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
        expect(`${window.location.pathname}${window.location.search}`).toBe('/app')
    })

    test('Option Shift N 으로 열고, 보내지 못하면 쓴 글이 남는다', async () => {
        const hub = await start()
        await act(async () => fireEvent.keyDown(document.body, { key: 'N', code: 'KeyN', altKey: true, shiftKey: true }))
        const dialog = await screen.findByRole('dialog', { name: '빠른 메모' })
        const save = within(dialog).getByRole<HTMLButtonElement>('button', { name: '적어 두기' })
        expect(save.disabled).toBe(true)

        hub.setOffline(true)
        const field = within(dialog).getByRole<HTMLTextAreaElement>('textbox', { name: '내용' })
        await act(async () => fireEvent.change(field, { target: { value: '우유' } }))
        await act(async () => fireEvent.click(save))
        expect((await within(dialog).findByText(/적어 두지 못했습니다/)).textContent).toContain('쓴 글은 그대로')
        expect(field.value).toBe('우유')
    })
})
