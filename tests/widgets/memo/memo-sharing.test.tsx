import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { MemoAccess, MemoRole, ReceivedInvite } from '@entities/memo/access/access.schema'
import { SetLocaleContext } from '@shared/i18n/use-set-locale'
import memoKo from '@shared/memo/messages/ko.json'
import { createMemoFolder, createMemoPage } from '@tests/support/create-memo-page'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import type { FakeReceived } from '@tests/support/fake-memo-access'
import { setUpFakeMemoHub } from '@tests/support/fake-memo-hub'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockMemoNavigation } from '@tests/support/memo-navigation'
import { mockNextIntl } from '@tests/support/next-intl'

const USER = { id: 'user-1', name: '김하늘', email: 'sky@example.com', role: 'admin' }

mock.module('@entities/auth/auth-client', () => ({
    authClient: { signOut: mock(), getSession: async () => ({ data: { user: USER, permissions: {} }, error: null }) },
}))
const { showError } = setUpFakeToast()
mockMemoNavigation()
mockNextIntl(memoKo)

const { MemoApp } = await import('@widgets/memo/memo-app/memo-app.client')

const ME = { id: 'user-1', name: '김하늘', image: null }
const SEOYEON = { id: 'u1', name: '김서연', image: null }
const JUNHO = { id: 'u2', name: '박준호', image: null }

const OWN_ACCESS: MemoAccess = {
    role: 'owner',
    owner: ME,
    inherits: true,
    members: [{ ...SEOYEON, email: 'seoyeon@example.com', role: 'editor', pageId: 'trip', pageTitle: '제주 3일', isInherited: false }],
    invites: [],
    requests: [
        {
            id: 'request-1',
            person: JUNHO,
            email: 'junho@example.com',
            role: 'viewer',
            message: '일정만 볼게요',
            createdAt: '2026-12-29T00:00:00.000Z',
        },
    ],
}

const INVITE: ReceivedInvite = {
    id: 'invite-9',
    title: '가을 준비',
    kind: 'page',
    role: 'commenter',
    from: SEOYEON,
    expiresAt: null,
    createdAt: '2026-12-29T00:00:00.000Z',
}

const createReceived = (role: MemoRole): FakeReceived => ({
    spaceId: 'space-1',
    owner: SEOYEON,
    roles: { 'osaka': role, 'osaka-day': role },
    pages: [
        createMemoFolder({ id: 'osaka', title: '오사카' }),
        createMemoPage({ id: 'osaka-day', title: '첫째 날', parentId: 'osaka', seq: 900, tags: ['비밀'] }),
    ],
})

const WIDE_SCREEN_PX = 1440
const copied: string[] = []

const start = async (path: string, options: Partial<Parameters<typeof setUpFakeMemoHub>[0]> = {}) => {
    window.history.replaceState(null, '', path)
    const hub = setUpFakeMemoHub({
        pages: [
            createMemoFolder({ id: 'notes', systemName: 'notes', title: '메모', position: 'a0' }),
            createMemoFolder({ id: 'team', title: '회사', position: 'a1', isShared: true }),
            createMemoPage({ id: 'trip', title: '제주 3일', parentId: 'notes' }),
        ],
        access: { trip: OWN_ACCESS, team: { ...OWN_ACCESS, requests: [] } },
        ...options,
    })
    const Wrapper = createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } }))
    render(
        <Wrapper>
            <SetLocaleContext value={() => undefined}>
                <TooltipProvider>
                    <MemoApp user={USER} renderedAddress={path.split('#')[0] ?? path} defaultCollapsed={false} />
                </TooltipProvider>
            </SetLocaleContext>
        </Wrapper>,
    )
    return hub
}

const press = (element: HTMLElement) => act(async () => fireEvent.click(element))
const body = () => screen.getByRole('region', { name: '메모 본문' })
const readNotice = () => document.querySelector('[data-slot="share-notice"]')?.textContent ?? ''
const chooseItem = async (trigger: HTMLElement, name: string) => {
    await act(async () => fireEvent.keyDown(trigger, { key: 'Enter' }))
    await press(await screen.findByRole('menuitem', { name }))
}
const listItems = async (trigger: HTMLElement) => {
    await act(async () => fireEvent.keyDown(trigger, { key: 'Enter' }))
    return (await screen.findAllByRole('menuitem')).map(({ textContent }) => textContent)
}
/** The one of the sidebar. A phone has the same tree on its first screen. */
const findTree = async (name: string) => {
    const [tree] = await screen.findAllByRole('tree', { name })
    if (tree === undefined) throw new Error(name)
    return tree
}
const openPeople = async () => {
    await press(await within(body()).findByRole('button', { name: '공유' }))
    const dialog = within(await screen.findByRole('dialog', { name: '공유' }))
    await dialog.findByRole('region', { name: '함께 보는 사람' })
    return dialog
}

beforeEach(() => {
    copied.length = 0
    sessionStorage.clear()
    window.innerWidth = WIDE_SCREEN_PX
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (text: string) => void copied.push(text) } })
})

afterEach(() => {
    cleanup()
    mock.restore()
})

describe('사람 초대', () => {
    test('이메일로 초대하면 링크를 복사하고 기다리는 초대에 보인다', async () => {
        const hub = await start('/app/p/trip')
        const dialog = await openPeople()
        fireEvent.change(dialog.getByRole('textbox', { name: '사람 초대' }), { target: { value: ' minji@example.com ' } })
        fireEvent.change(dialog.getByRole('combobox', { name: '초대할 사람의 역할' }), { target: { value: 'commenter' } })
        await press(dialog.getByRole('button', { name: '초대' }))

        const invites = await dialog.findByRole('region', { name: '기다리는 초대' })
        expect(within(invites).getByText('minji@example.com')).toBeTruthy()
        expect(hub.sharing.access.get('trip')?.invites[0]).toMatchObject({ email: 'minji@example.com', role: 'commenter' })
        expect(copied).toEqual([`${window.location.origin}/app/invite#token%20of%20invite-1`])

        await press(within(invites).getByRole('button', { name: 'minji@example.com 초대 거두기' }))
        await waitFor(() => expect(hub.sharing.access.get('trip')?.invites).toEqual([]))
    })

    test('링크는 고른 역할로 만들고 주소를 남겨 둔다', async () => {
        const hub = await start('/app/p/trip')
        const dialog = await openPeople()
        await press(dialog.getByRole('button', { name: '링크 만들기' }))
        const address = await dialog.findByRole('textbox', { name: '초대 링크' })
        expect(address.getAttribute('value')).toEndWith('/app/invite#token%20of%20invite-1')
        expect(hub.sharing.access.get('trip')?.invites[0]).toMatchObject({ email: null, role: 'viewer' })
    })

    test('역할을 바꾸고, 빼고, 요청에 답한다', async () => {
        const hub = await start('/app/p/trip')
        const dialog = await openPeople()
        expect(dialog.getByText(/일정만 볼게요/)).toBeTruthy()
        await press(dialog.getByRole('button', { name: '허용' }))
        await waitFor(() =>
            expect(hub.sharing.access.get('trip')?.members.map(({ name, role }) => [name, role])).toContainEqual(['박준호', 'viewer']),
        )

        fireEvent.change(await dialog.findByRole('combobox', { name: '김서연의 역할' }), { target: { value: 'manager' } })
        await waitFor(() => expect(hub.sharing.access.get('trip')?.members[0]?.role).toBe('manager'))
        await press(await dialog.findByRole('button', { name: '박준호 빼기' }))
        await waitFor(() => expect(hub.sharing.access.get('trip')?.members.map(({ name }) => name)).toEqual(['김서연']))
    })

    test('함께 보는 폴더로 옮기기 전에 누가 보게 되는지 묻는다', async () => {
        const hub = await start('/app/p/trip')
        await chooseItem(await within(body()).findByRole('button', { name: '더 보기' }), '옮기기')
        const picker = within(await screen.findByRole('dialog'))
        await press(picker.getByText('회사'))
        await press(picker.getByRole('button', { name: '옮기기' }))

        const question = within(await screen.findByRole('alertdialog', { name: '함께 보는 폴더로 옮길까요?' }))
        expect(await question.findByText(/김서연 님에게도 보이게 됩니다/)).toBeTruthy()
        expect(hub.getPage('trip')?.parentId).toBe('notes')
        await press(question.getByRole('button', { name: '옮기기' }))
        await waitFor(() => expect(hub.getPage('trip')?.parentId).toBe('team'))
        await waitFor(() => expect(readNotice()).toContain('함께 보는 폴더에 있는 메모'))
    })
})

describe('공유받은 메모', () => {
    test('보기만 하는 사람에게는 고치는 것이 없다', async () => {
        await start('/app/p/osaka-day', { received: [createReceived('viewer')] })
        await screen.findByRole('heading', { name: '첫째 날', level: 1 })
        expect(readNotice()).toBe('김서연 님의 메모보기만 할 수 있음')
        expect(within(body()).queryByRole('button', { name: '질문하기' })).toBeNull()
        const names = await listItems(within(body()).getByRole('button', { name: '더 보기' }))
        expect(names).toEqual([
            '모양',
            '이 기기에 두기',
            '공유',
            '일정, 메일, 파일 잇기',
            'Markdown 으로 복사',
            'Markdown 파일로 받기',
            '발표하기',
            '인쇄',
        ])
    })

    test('사이드바의 공유에 모이고 주인의 태그는 보이지 않는다', async () => {
        await start('/app/shared', { received: [createReceived('editor')] })
        const list = await screen.findByRole('region', { name: '메모 목록' })
        expect(await within(list).findByText('김서연 님의 메모 · 고칠 수 있음')).toBeTruthy()
        expect(within(list).getByText('회사')).toBeTruthy()
        expect(screen.queryByText('비밀')).toBeNull()
    })

    test('받은 폴더는 내 폴더와 따로 보인다', async () => {
        await start('/app/shared', { received: [createReceived('editor')] })
        const tree = await findTree('공유받은 폴더')
        expect(within(tree).getByRole('treeitem', { name: /오사카/ })).toBeTruthy()
        expect(within(await findTree('폴더')).queryByRole('treeitem', { name: /오사카/ })).toBeNull()
    })

    test('고칠 수 있으면 그 폴더에 새 메모를 만들고, 메모는 주인의 것이 된다', async () => {
        const hub = await start('/app/f/osaka', { received: [createReceived('editor')] })
        const list = await screen.findByRole('region', { name: '메모 목록' })
        await press(await within(list).findByRole('button', { name: '새 메모' }))
        await waitFor(() => expect(hub.sent.some(({ type }) => type === 'page.create')).toBe(true))
        await waitFor(() => expect(readNotice()).toContain('김서연 님의 메모'))
    })

    test('초대받은 폴더는 지우는 대신 나가고, 기기의 사본도 없어진다', async () => {
        const hub = await start('/app/shared', { received: [createReceived('editor')] })
        const tree = await findTree('공유받은 폴더')
        await act(async () => fireEvent.contextMenu(within(tree).getByRole('treeitem', { name: /오사카/ })))
        expect(screen.queryByRole('menuitem', { name: '지우기' })).toBeNull()
        await press(await screen.findByRole('menuitem', { name: '나가기' }))
        await press(within(await screen.findByRole('alertdialog')).getByRole('button', { name: '나가기' }))
        await waitFor(() => expect(screen.queryAllByRole('tree', { name: '공유받은 폴더' })).toEqual([]))
        expect(hub.calls.some(({ path, method }) => method === 'DELETE' && path.endsWith('/pages/osaka/access/user-1'))).toBe(true)
    })
})

describe('받은 초대', () => {
    test('목록에서 받아들이면 그 메모가 열린다', async () => {
        await start('/app/shared', { invites: [INVITE], links: { 'invite-9': createReceived('commenter') } })
        const invites = await screen.findByRole('region', { name: '받은 초대' })
        await press(within(invites).getByRole('button', { name: '받아들이기' }))
        const dialog = within(await screen.findByRole('alertdialog', { name: '메모 초대' }))
        expect(dialog.getByText(/김서연 님이 ‘가을 준비’에 초대했습니다/)).toBeTruthy()
        await press(dialog.getByRole('button', { name: '받아들이기' }))
        await waitFor(() => expect(window.location.pathname).toBe('/app/p/osaka'))
        await waitFor(() => expect(screen.queryByRole('region', { name: '받은 초대' })).toBeNull())
    })

    test('링크로 열면 묻고 나서 받아들인다', async () => {
        await start('/app/invite#abc', { links: { abc: createReceived('viewer') } })
        const dialog = within(await screen.findByRole('alertdialog', { name: '메모 초대' }))
        await press(dialog.getByRole('button', { name: '받아들이기' }))
        await waitFor(() => expect(window.location.pathname).toBe('/app/p/osaka'))
        expect(sessionStorage.length).toBe(0)
    })

    test('로그인을 거쳐 와도 링크를 기억하고, 끝난 초대는 까닭을 알린다', async () => {
        sessionStorage.setItem('memo-invite', 'gone')
        await start('/app/invite')
        const dialog = within(await screen.findByRole('alertdialog', { name: '메모 초대' }))
        await press(dialog.getByRole('button', { name: '받아들이기' }))
        await waitFor(() => expect(showError).toHaveBeenCalledWith('끝났거나 거둔 초대입니다.'))
        await press(dialog.getByRole('button', { name: '취소' }))
        expect(window.location.pathname).toBe('/app')
    })
})

test('볼 수 없는 메모는 접근을 요청한다', async () => {
    const hub = await start('/app/p/secret')
    await press(await within(body()).findByRole('button', { name: '접근 요청' }))
    const dialog = within(await screen.findByRole('dialog', { name: '접근 요청' }))
    fireEvent.change(dialog.getByRole('textbox', { name: '남길 말' }), { target: { value: '같이 볼게요' } })
    await press(dialog.getByRole('button', { name: '요청 보내기' }))
    await waitFor(() => expect(hub.sharing.requests).toEqual([{ pageId: 'secret', body: { role: 'viewer', message: '같이 볼게요' } }]))
})
