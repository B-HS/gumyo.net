import { afterEach, beforeEach, describe, expect, mock, setSystemTime, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as sonner from 'sonner'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { SetLocaleContext } from '@shared/i18n/use-set-locale'
import memoKo from '@shared/memo/messages/ko.json'
import { createMemoFolder, createMemoPage } from '@tests/support/create-memo-page'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeMemoHub } from '@tests/support/fake-memo-hub'
import { mockMemoNavigation } from '@tests/support/memo-navigation'
import { mockNextIntl } from '@tests/support/next-intl'

const PATIENCE = { timeout: 4_000 }
const USER = { id: 'user-1', name: '김하늘', email: 'sky@example.com', role: 'admin' }
const PASSWORD = '아주 아주 긴 비밀번호'
const NEXT_PASSWORD = '더 긴 비밀번호 둘'
const TEXT = '통장은 책상 서랍에 있다'
const MS_PER_MINUTE = 60_000

const toast = Object.assign(mock(), { success: mock(), error: mock() })
mock.module('sonner', () => ({ ...sonner, toast }))
mock.module('@entities/auth/auth-client', () => ({
    authClient: { signOut: mock(), getSession: async () => ({ data: { user: USER, permissions: {} }, error: null }) },
}))
mockMemoNavigation()
mockNextIntl(memoKo)

const { MemoApp } = await import('@widgets/memo/memo-app/memo-app.client')

const PAGES = [
    createMemoFolder({ id: 'notes', systemName: 'notes', title: '메모', position: 'a0' }),
    createMemoPage({ id: 'secret', title: '집안일', parentId: 'notes', snippet: TEXT }),
    createMemoPage({ id: 'tagged', title: '여행', parentId: 'notes', tags: ['여행'] }),
]
const BODIES = { secret: [{ type: 'paragraph', content: [{ type: 'text', text: TEXT }] }] }

const press = (element: HTMLElement) => act(async () => fireEvent.click(element))
const openMenu = (button: HTMLElement) => act(async () => fireEvent.keyDown(button, { key: 'Enter' }))
const write = (field: HTMLElement, value: string) => act(async () => fireEvent.change(field, { target: { value } }))

const show = (path: string) => {
    window.history.replaceState(null, '', path)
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
}

const start = (path = '/app/p/secret') => {
    const hub = setUpFakeMemoHub({ pages: PAGES, bodies: BODIES })
    show(path)
    return hub
}

const pane = () => screen.getByRole('region', { name: '메모 본문' })

const chooseInMenu = async (name: string) => {
    await openMenu(await within(pane()).findByRole('button', { name: '더 보기' }, PATIENCE))
    await press(await screen.findByRole('menuitem', { name }))
}

const waitForClosed = () => waitFor(() => expect(screen.queryAllByRole('dialog').length).toBe(0), PATIENCE)

/** Goes through the first lock and returns the recovery key. */
const lockFirst = async () => {
    await waitFor(() => expect(pane().textContent).toContain(TEXT), PATIENCE)
    await chooseInMenu('메모 잠그기')
    const dialog = within(await screen.findByRole('dialog', { name: '메모 잠그기' }))
    await write(await dialog.findByLabelText('새 비밀번호', undefined, PATIENCE), PASSWORD)
    await write(dialog.getByLabelText('비밀번호 한 번 더'), PASSWORD)
    await write(dialog.getByLabelText('힌트'), '늘 쓰던 것')
    await press(dialog.getByRole('button', { name: '다음' }))
    const code = (await dialog.findByLabelText('복구 키', undefined, PATIENCE)).textContent
    await press(dialog.getByRole('checkbox', { name: '복구 키를 안전한 곳에 저장했습니다' }))
    await press(dialog.getByRole('button', { name: '저장하고 마치기' }))
    await waitForClosed()
    return code
}

const closeLock = async () => {
    await press(await within(pane()).findByRole('button', { name: '지금 잠그기' }, PATIENCE))
    return within(await screen.findByRole('form', { name: '잠긴 메모입니다' }, PATIENCE))
}

beforeEach(() => {
    window.innerWidth = 1440
    toast.mockClear()
    toast.success.mockClear()
    toast.error.mockClear()
})

afterEach(() => {
    cleanup()
    setSystemTime()
    window.localStorage.clear()
    Reflect.deleteProperty(globalThis, 'indexedDB')
})

describe('메모 잠그기', () => {
    test('처음에는 비밀번호를 정하고, 복구 키를 저장했다고 해야 끝난다', async () => {
        const hub = start()
        await waitFor(() => expect(pane().textContent).toContain(TEXT), PATIENCE)
        await chooseInMenu('메모 잠그기')
        const dialog = within(await screen.findByRole('dialog', { name: '메모 잠그기' }))
        const password = await dialog.findByLabelText('새 비밀번호', undefined, PATIENCE)
        expect(dialog.getByText('지금까지의 편집 이력과 버전이 지워집니다.')).toBeDefined()

        const next = dialog.getByRole('button', { name: '다음' })
        await write(password, '짧은 것')
        await write(dialog.getByLabelText('비밀번호 한 번 더'), '짧은 것')
        expect(next).toHaveProperty('disabled', true)
        expect(dialog.getByText('10자보다 짧습니다.')).toBeDefined()
        await write(password, PASSWORD)
        await write(dialog.getByLabelText('비밀번호 한 번 더'), '다른 비밀번호')
        expect(dialog.getByText('두 비밀번호가 다릅니다.')).toBeDefined()
        await write(dialog.getByLabelText('비밀번호 한 번 더'), PASSWORD)
        await write(dialog.getByLabelText('힌트'), `내 비밀번호는 ${PASSWORD}`)
        expect(dialog.getByText('힌트에 비밀번호가 그대로 들어 있습니다.')).toBeDefined()
        expect(next).toHaveProperty('disabled', true)
        await write(dialog.getByLabelText('힌트'), '')
        await press(next)

        await dialog.findByLabelText('복구 키', undefined, PATIENCE)
        expect(dialog.getByRole('button', { name: '저장하고 마치기' })).toHaveProperty('disabled', true)
        expect(hub.vault.keys.size).toBe(0)
        await press(dialog.getByRole('checkbox', { name: '복구 키를 안전한 곳에 저장했습니다' }))
        await press(dialog.getByRole('button', { name: '저장하고 마치기' }))
        await waitForClosed()

        expect(hub.vault.texts.has('secret')).toBe(true)
        expect(toast.success).toHaveBeenCalledWith('메모를 잠갔습니다')
        await waitFor(() => expect(pane().textContent).toContain(TEXT), PATIENCE)
        expect(JSON.stringify(hub.calls.filter(({ path }) => path.includes('vault') || path.endsWith('/lock')))).not.toContain(PASSWORD)
    }, 30_000)

    test('목록에는 자물쇠와 "잠긴 메모"만 보인다', async () => {
        start()
        await lockFirst()
        const list = screen.getByRole('region', { name: '메모 목록' })
        await waitFor(() => expect(within(list).getByText('잠긴 메모')).toBeDefined(), PATIENCE)
        expect(list.textContent).not.toContain('통장')
        await act(async () => Bun.sleep(300))
        expect(document.body.textContent).not.toContain('서버가 응답하지 않')
    }, 30_000)

    test('잠긴 메모에는 배포, 이력, AI 질문이 없다', async () => {
        start()
        await lockFirst()
        await waitFor(() => expect(within(pane()).getByRole('button', { name: '지금 잠그기' })).toBeDefined(), PATIENCE)
        expect(within(pane()).queryByRole('button', { name: 'AI 질문' })).toBeNull()
        await openMenu(within(pane()).getByRole('button', { name: '더 보기' }))
        const names = (await screen.findAllByRole('menuitem')).map(({ textContent }) => textContent)
        expect(names).toContain('잠금 없애기')
        expect(names.some((name) => ['웹에 배포', '편집 이력', 'Markdown으로 복사'].includes(name ?? ''))).toBe(false)
    }, 30_000)

    test('태그가 있으면 까닭을 알리고 창을 열지 않는다', async () => {
        start('/app/p/tagged')
        await screen.findByRole('region', { name: '메모 본문' })
        await chooseInMenu('메모 잠그기')
        expect(toast.error).toHaveBeenCalledWith('태그가 있는 메모는 잠글 수 없습니다. 본문의 태그를 지운 뒤 잠그세요.')
        expect(screen.queryAllByRole('dialog').length).toBe(0)
    }, 30_000)

    test('인터넷이 없으면 잠그지 않고 알린다', async () => {
        const hub = start()
        await lockFirst()
        await chooseInMenu('잠금 없애기')
        hub.setOffline(true)
        await press(within(await screen.findByRole('dialog')).getByRole('button', { name: '잠금 없애기' }))
        await waitFor(() => expect(toast.error).toHaveBeenCalledWith('인터넷에 연결된 뒤 다시 시도하세요.'), PATIENCE)
        expect(hub.vault.texts.has('secret')).toBe(true)
    }, 30_000)
})

describe('잠긴 메모 열기', () => {
    test('지금 잠그면 글이 사라지고, 틀리면 힌트를 보이고, 맞으면 열린다', async () => {
        start()
        await lockFirst()
        const form = await closeLock()
        expect(pane().textContent).not.toContain(TEXT)

        await write(form.getByLabelText('비밀번호'), '틀린 비밀번호 하나')
        await press(form.getByRole('button', { name: '열기' }))
        expect(await form.findByText('비밀번호가 맞지 않습니다.', undefined, PATIENCE)).toBeDefined()
        expect(form.getByText('힌트: 늘 쓰던 것')).toBeDefined()

        await write(form.getByLabelText('비밀번호'), PASSWORD)
        await press(form.getByRole('button', { name: '열기' }))
        await waitFor(() => expect(pane().textContent).toContain(TEXT), PATIENCE)
    }, 30_000)

    test('앱을 다시 열면 잠겨 있고, 복구 키로도 열린다', async () => {
        start()
        const code = await lockFirst()
        cleanup()
        show('/app/p/secret')
        const form = within(await screen.findByRole('form', { name: '잠긴 메모입니다' }, PATIENCE))
        await press(form.getByRole('button', { name: '복구 키로 열기' }))
        await write(form.getByLabelText('복구 키'), code ?? '')
        await press(form.getByRole('button', { name: '열기' }))
        await waitFor(() => expect(pane().textContent).toContain(TEXT), PATIENCE)
        expect(toast).toHaveBeenCalledWith('복구 키로 열었습니다. 설정의 잠금에서 새 비밀번호를 정할 수 있습니다.')
    }, 30_000)

    test('인터넷이 없어도 이 기기에 있는 잠긴 메모를 연다', async () => {
        const hub = start()
        await lockFirst()
        cleanup()
        hub.setOffline(true)
        show('/app/p/secret')
        const form = within(await screen.findByRole('form', { name: '잠긴 메모입니다' }, PATIENCE))
        await write(form.getByLabelText('비밀번호'), PASSWORD)
        await press(form.getByRole('button', { name: '열기' }))
        await waitFor(() => expect(pane().textContent).toContain(TEXT), PATIENCE)
    }, 30_000)

    test('닫힌 메모는 비밀번호를 넣어야 지워진다', async () => {
        const hub = start()
        await lockFirst()
        await closeLock()
        await chooseInMenu('지우기')
        const dialog = within(await screen.findByRole('dialog', { name: '잠긴 메모 지우기' }))
        await write(await dialog.findByLabelText('비밀번호', undefined, PATIENCE), '틀린 비밀번호')
        await press(dialog.getByRole('button', { name: '열기' }))
        await dialog.findByText('비밀번호가 맞지 않습니다.', undefined, PATIENCE)
        expect(hub.getPage('secret')?.trashedAt).toBeNull()
        await write(dialog.getByLabelText('비밀번호'), PASSWORD)
        await press(dialog.getByRole('button', { name: '열기' }))
        await waitFor(() => expect(hub.getPage('secret')?.trashedAt).not.toBeNull(), PATIENCE)
        await waitForClosed()
    })

    test('8분 동안 손대지 않으면 저절로 잠긴다', async () => {
        start()
        await lockFirst()
        await within(pane()).findByRole('button', { name: '지금 잠그기' }, PATIENCE)
        setSystemTime(new Date(Date.now() + 9 * MS_PER_MINUTE))
        await act(async () => fireEvent.keyDown(document.body, { key: 'a' }))
        expect(await screen.findByRole('form', { name: '잠긴 메모입니다' }, PATIENCE)).toBeDefined()
    }, 30_000)

    test('잠금을 없애면 보통 메모로 돌아간다', async () => {
        const hub = start()
        await lockFirst()
        await chooseInMenu('잠금 없애기')
        await press(within(await screen.findByRole('dialog')).getByRole('button', { name: '잠금 없애기' }))
        await waitForClosed()
        expect(hub.vault.texts.has('secret')).toBe(false)
        await waitFor(() => expect(within(pane()).queryByRole('button', { name: '지금 잠그기' })).toBeNull(), PATIENCE)
        await waitFor(() => expect(pane().textContent).toContain(TEXT), PATIENCE)
    }, 30_000)
})

describe('잠금 설정', () => {
    const openLockSettings = async () => {
        await openMenu((await screen.findAllByRole('button', { name: /계정 메뉴/ }))[0]!)
        await press(await screen.findByRole('menuitem', { name: '설정' }))
        await press(within(await screen.findByRole('dialog', { name: '설정' })).getByRole('button', { name: '잠금: 열기' }))
        return within(await screen.findByRole('dialog', { name: '잠금' }))
    }

    test('정한 비밀번호가 없으면 어디서 정하는지 알린다', async () => {
        start()
        const dialog = await openLockSettings()
        expect(await dialog.findByText(/아직 정한 비밀번호가 없습니다/, undefined, PATIENCE)).toBeDefined()
    }, 30_000)

    test('비밀번호를 바꾸면 새 비밀번호로 열린다', async () => {
        start()
        await lockFirst()
        await press((await openLockSettings()).getByRole('button', { name: '비밀번호 바꾸기: 열기' }))
        const dialog = within(await screen.findByRole('dialog', { name: '비밀번호 바꾸기' }))
        await write(dialog.getByLabelText('지금 비밀번호'), '틀린 비밀번호 하나')
        await write(dialog.getByLabelText('새 비밀번호'), NEXT_PASSWORD)
        await write(dialog.getByLabelText('비밀번호 한 번 더'), NEXT_PASSWORD)
        await press(dialog.getByRole('button', { name: '바꾸기' }))
        expect(await dialog.findByText('비밀번호가 맞지 않습니다.', undefined, PATIENCE)).toBeDefined()
        await write(dialog.getByLabelText('지금 비밀번호'), PASSWORD)
        await press(dialog.getByRole('button', { name: '바꾸기' }))
        await waitForClosed()

        const form = await closeLock()
        await write(form.getByLabelText('비밀번호'), NEXT_PASSWORD)
        await press(form.getByRole('button', { name: '열기' }))
        await waitFor(() => expect(pane().textContent).toContain(TEXT), PATIENCE)
    }, 30_000)

    test('로그인한 지 오래면 재설정하지 않고 다시 로그인하라고 한다', async () => {
        const hub = start()
        await lockFirst()
        hub.vault.state.isOld = true
        await press((await openLockSettings()).getByRole('button', { name: '비밀번호 재설정: 열기' }))
        const dialog = within(await screen.findByRole('dialog', { name: '비밀번호 재설정' }))
        await write(dialog.getByLabelText('새 비밀번호'), NEXT_PASSWORD)
        await write(dialog.getByLabelText('비밀번호 한 번 더'), NEXT_PASSWORD)
        await press(dialog.getByRole('button', { name: '다음' }))
        await press(await dialog.findByRole('checkbox', undefined, PATIENCE))
        await press(dialog.getByRole('button', { name: '저장하고 마치기' }))
        await waitFor(() => expect(toast.error).toHaveBeenCalledWith(expect.stringContaining('로그아웃하고 다시 로그인')), PATIENCE)
        expect(hub.vault.keys.size).toBe(1)
    }, 30_000)
})
