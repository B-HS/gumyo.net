import { afterEach, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient } from '@tanstack/react-query'
import type { ComponentProps, FC } from 'react'
import ko from '@shared/rbms/messages/ko.json'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

const LinkStub: FC<ComponentProps<'a'>> = (props) => <a {...props} />

mockNextIntl(ko)
mock.module('@shared/i18n/navigation', () => ({
    Link: LinkStub,
    usePathname: () => '/charts/abc',
    getPathname: ({ href }: { href: string }) => `/ja${href}`,
}))

const { showSuccess, showError } = setUpFakeToast()
const { AddToFolderMenu } = await import('@widgets/rbms/add-to-folder-menu/add-to-folder-menu')

const { addMenu: text } = ko.browse.folder
const MD5 = 'a'.repeat(32)
const USER = { id: 'user-1', name: '홍길동', email: null, image: null, role: 'user', loginId: 'hong' }
const CHANGE = { added: 1, removed: 0, skipped: 0, item_count: 1, updated_at: 2 }

const createFolder = (id: string, name: string, itemCount: number) => ({
    id,
    name,
    description: '',
    is_public: false,
    position: 0,
    item_count: itemCount,
    updated_at: 1,
})

const open = (user: unknown, props: Partial<ComponentProps<typeof AddToFolderMenu>> = {}) => {
    const answers: Record<string, () => Response> = {
        'GET /api/auth/get-session': () => Response.json(user === null ? null : { user }),
        'GET /api/fe/me/folders': () =>
            createDataResponse([createFolder('uf_1', '담은 폴더', 3), createFolder('uf_2', '빈 폴더', 0), createFolder('uf_3', '꽉 찬 폴더', 2000)]),
        [`GET /api/fe/me/folders/containing/${MD5}`]: () => createDataResponse(['uf_1']),
        'POST /api/fe/me/folders': () => createDataResponse(createFolder('uf_4', '새 폴더', 0)),
        'POST /api/fe/me/folders/uf_2/items': () => createDataResponse(CHANGE),
        'POST /api/fe/me/folders/uf_1/items/remove': () => createDataResponse(CHANGE),
        'POST /api/fe/me/folders/uf_4/items': () => createErrorResponse(409, 'IR_FOLDER_LIMIT_EXCEEDED', '서버의 문장'),
    }
    const calls = stubHub(({ method, path }) => answers[`${method} ${path}`]?.() ?? new Response(null, { status: 500 }))
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const view = render(<AddToFolderMenu md5={MD5.toUpperCase()} title=' 곡 ' {...props} />, { wrapper: createQueryWrapper(queryClient) })
    return { calls, view }
}

const openMenu = async () => {
    await waitFor(() => expect(screen.getByRole('button', { name: text.trigger })).toHaveProperty('disabled', false))
    fireEvent.keyDown(screen.getByRole('button', { name: text.trigger }), { key: 'Enter' })
    await screen.findByRole('menuitemcheckbox', { name: /담은 폴더/ })
}

afterEach(() => mock.restore())

test('md5 가 해시가 아니면 아무것도 그리지 않는다', () => {
    expect(open(null, { md5: 'zz' }).view.container.childElementCount).toBe(0)
})

test('세션을 읽는 동안은 막힌 버튼, 비로그인이면 돌아올 주소가 있는 로그인 링크다', async () => {
    open(null, { placement: 'bar' })
    expect(screen.getByRole('button', { name: text.trigger })).toHaveProperty('disabled', true)

    const link = await screen.findByRole('link', { name: text.signIn })
    expect(link.getAttribute('href')).toBe('/login?next=%2Fja%2Fcharts%2Fabc')
})

test('게임 계정이 없으면 계정을 잇는 화면으로 보낸다', async () => {
    open({ ...USER, loginId: null })

    expect((await screen.findByRole('link', { name: text.connect })).getAttribute('href')).toBe('/connect?next=%2Fja%2Fcharts%2Fabc')
})

test('열기 전에는 폴더를 읽지 않고, 넣고 뺀 뒤에도 메뉴가 열려 있다', async () => {
    const { calls } = open(USER)
    await waitFor(() => expect(screen.getByRole('button', { name: text.trigger })).toHaveProperty('disabled', false))
    expect(calls.some(({ path }) => path.startsWith('/api/fe/'))).toBe(false)

    await openMenu()
    const [contained, empty, full] = screen.getAllByRole('menuitemcheckbox')
    expect([contained, empty].map((item) => item?.getAttribute('aria-checked'))).toEqual(['true', 'false'])
    expect(full?.getAttribute('aria-disabled')).toBe('true')

    fireEvent.click(screen.getByRole('menuitemcheckbox', { name: /빈 폴더/ }))
    await waitFor(() => expect(showSuccess).toHaveBeenCalledWith("'빈 폴더' 에 넣었습니다."))
    expect(calls.find(({ path }) => path.endsWith('uf_2/items'))?.body).toEqual({ items: [{ md5: MD5, title: ' 곡 ', artist: '', note: '' }] })

    await waitFor(() => expect(screen.getByRole('menuitemcheckbox', { name: /담은 폴더/ }).hasAttribute('aria-disabled')).toBe(false))
    fireEvent.click(screen.getByRole('menuitemcheckbox', { name: /담은 폴더/ }))
    await waitFor(() => expect(showSuccess).toHaveBeenCalledWith("'담은 폴더' 에서 뺐습니다."))
})

test('폴더를 빠르게 두 번 눌러도 요청은 한 번이다', async () => {
    const { calls } = open(USER)
    await openMenu()
    const item = screen.getByRole('menuitemcheckbox', { name: /빈 폴더/ })
    fireEvent.click(item)
    fireEvent.click(item)

    await waitFor(() => expect(showSuccess).toHaveBeenCalledWith("'빈 폴더' 에 넣었습니다."))
    await waitFor(() => expect(item.hasAttribute('aria-disabled')).toBe(false))
    expect(calls.filter(({ method }) => method === 'POST')).toHaveLength(1)
})

test('폴더는 만들었지만 곡을 넣지 못했으면 그렇게 알린다', async () => {
    open(USER)
    await openMenu()
    fireEvent.click(screen.getByRole('menuitem', { name: text.createAndAdd }))
    fireEvent.change(await screen.findByRole('textbox', { name: ko.pages.folder.meta.name }), { target: { value: '새 폴더' } })
    fireEvent.click(screen.getByRole('button', { name: text.dialogSubmit }))

    await waitFor(() => expect(showError).toHaveBeenCalledTimes(1))
    expect(String(showError.mock.calls[0]?.[0])).toStartWith('폴더는 만들었지만 곡을 넣지 못했습니다. 한도를 넘었습니다.')
    await waitFor(() => expect(screen.queryAllByRole('dialog')).toHaveLength(0))
})
