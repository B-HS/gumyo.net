import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as navigation from 'next/navigation'
import * as driveApi from '@entities/drive/drive.api'
import { createTestAuthClient } from '@tests/support/create-test-auth-client'
import { setUpFakeToast } from '@tests/support/fake-toast'

const USER = { id: 'user-1', name: '홍길동', email: 'hong@example.com', image: null, role: 'user' }

const listKindUsage = mock<() => Promise<{ kind: string; count: number; sizeBytes: number }[]>>()
const respondToSession = mock<() => Promise<Response>>()
const respondToUpdate = mock<(body: unknown) => Promise<Response>>()
const replace = mock()
const router = { push: mock(), replace, refresh: mock(), prefetch: mock(), back: mock(), forward: mock() }
const authClient = createTestAuthClient((path, body) => (path === '/api/auth/update-user' ? respondToUpdate(body) : respondToSession()))

mock.module('@entities/auth/auth-client', () => ({ authClient }))
mock.module('@entities/drive/drive.api', () => ({ ...driveApi, listKindUsage }))
mock.module('next/navigation', () => ({
    ...navigation,
    usePathname: () => '/mypage',
    useSearchParams: () => new URLSearchParams(),
    useRouter: () => router,
}))

const { showSuccess, showError } = setUpFakeToast()

const { StorageProviders } = await import('@shared/storage/providers/storage-providers.client')
const { getQueryClient } = await import('@shared/query/query-client')
const { StorageHeader } = await import('@widgets/storage/site-header/storage-header.client')
const { MyPage } = await import('@widgets/storage/my-page/my-page.client')

const renderPage = async () => {
    render(
        <StorageProviders initialLocale='ko'>
            <StorageHeader />
            <MyPage initialUser={USER} />
        </StorageProviders>,
    )
    await screen.findByRole('button', { name: '계정 메뉴, 홍길동' })
}

const getNameInput = () => screen.getByRole<HTMLInputElement>('textbox', { name: '이름' })
const getSaveButton = () => screen.getByRole<HTMLButtonElement>('button', { name: '저장' })
const typeName = (value: string) => fireEvent.change(getNameInput(), { target: { value } })
const submit = () => fireEvent.submit(getNameInput())

beforeEach(() => {
    listKindUsage.mockReset().mockImplementation(async () => [])
    respondToSession.mockReset().mockImplementation(async () => Response.json({ user: USER }))
    respondToUpdate.mockReset().mockImplementation(async () => Response.json({ status: true }))
    replace.mockClear()
    router.push.mockClear()
    getQueryClient().clear()
    window.history.replaceState(null, '', '/mypage')
})

afterEach(() => window.history.replaceState(null, '', '/'))

describe('종류별 사용량', () => {
    test('종류마다 크기와 파일 수를 큰 것부터 보인다', async () => {
        listKindUsage.mockImplementation(async () => [
            { kind: 'video', count: 2, sizeBytes: 3 * 1024 * 1024 },
            { kind: 'image', count: 40, sizeBytes: 1024 * 1024 },
        ])
        await renderPage()

        const bars = await screen.findAllByRole('progressbar')
        expect(bars.map((bar) => bar.getAttribute('aria-label'))).toEqual(['비디오', '이미지'])
        expect(screen.getByText('3.0 MB · 파일 2개')).toBeDefined()
    })

    test('파일이 없는 것과 불러오지 못한 것을 다르게 알린다', async () => {
        await renderPage()
        expect(await screen.findByText('아직 파일이 없습니다')).toBeDefined()
        cleanup()

        getQueryClient().clear()
        listKindUsage.mockImplementation(async () => {
            throw new Error('down')
        })
        await renderPage()
        expect(await screen.findByText('사용량을 불러오지 못했습니다', undefined, { timeout: 5000 })).toBeDefined()
    })
})

describe('이름 저장', () => {
    test('앞뒤 공백을 잘라 저장하고 머리말과 띠의 이름을 함께 바꾼다', async () => {
        await renderPage()
        expect(getSaveButton().disabled).toBe(true)

        respondToUpdate.mockImplementation(async () => {
            respondToSession.mockImplementation(async () => Response.json({ user: { ...USER, name: '새 이름' } }))
            return Response.json({ status: true })
        })
        typeName('  새 이름 ')
        submit()

        expect(await screen.findByRole('heading', { name: '새 이름' })).toBeDefined()
        expect(screen.getByRole('button', { name: '계정 메뉴, 새 이름' })).toBeDefined()
        expect(respondToUpdate).toHaveBeenCalledWith({ name: '새 이름' })
        expect(await screen.findByText(/^저장됨 \d{2}:\d{2}$/)).toBeDefined()
        expect(getNameInput().value).toBe('새 이름')
        expect(showSuccess).toHaveBeenCalledWith('이름이 변경되었습니다.')
    })

    test('서버가 거절하면 성공을 알리지 않고 입력을 남긴다', async () => {
        respondToUpdate.mockImplementation(async () => Response.json({ message: 'failed' }, { status: 500 }))
        await renderPage()
        typeName('새 이름')
        submit()

        await waitFor(() => expect(showError).toHaveBeenCalledWith('저장 실패'))
        expect(await screen.findByText('저장 실패')).toBeDefined()
        expect(showSuccess).not.toHaveBeenCalled()
        expect(replace).not.toHaveBeenCalled()
        expect(getNameInput().value).toBe('새 이름')
    })

    test('세션이 끝났으면 성공을 알리지 않고 로그인으로 보낸다', async () => {
        respondToUpdate.mockImplementation(async () => Response.json({ message: 'Unauthorized' }, { status: 401 }))
        await renderPage()
        typeName('새 이름')
        submit()

        await waitFor(() => expect(replace).toHaveBeenCalledWith('/login?next=%2Fmypage'))
        expect(showSuccess).not.toHaveBeenCalled()
    })

    test('공백뿐인 이름은 보내지 않는다', async () => {
        await renderPage()
        typeName('   ')
        submit()

        expect((await screen.findByRole('alert')).textContent).toBe('이름을 입력하세요.')
        expect(getNameInput().getAttribute('aria-invalid')).toBe('true')
        expect(respondToUpdate).not.toHaveBeenCalled()
    })
})

test('다른 계정으로 바뀌면 이전 계정의 입력을 버린다', async () => {
    await renderPage()
    typeName('새 이름')
    respondToSession.mockImplementation(async () => Response.json({ user: { ...USER, id: 'user-2', name: '김철수' } }))
    await getQueryClient().invalidateQueries()

    expect(await screen.findByRole('heading', { name: '김철수' })).toBeDefined()
    expect(getNameInput().value).toBe('김철수')
})

test('다른 탭에서 로그아웃하면 로그인으로 보내고, 세션을 읽지 못하면 그대로 둔다', async () => {
    await renderPage()
    respondToSession.mockImplementation(async () => Response.json({ message: 'down' }, { status: 500 }))
    await getQueryClient().invalidateQueries()
    expect(replace).not.toHaveBeenCalled()

    respondToSession.mockImplementation(async () => Response.json(null))
    await getQueryClient().invalidateQueries()
    await waitFor(() => expect(replace.mock.calls).toEqual([['/login?next=%2Fmypage']]))
})

test('되돌리기는 물어본 뒤 저장된 이름으로 돌린다', async () => {
    await renderPage()
    typeName('새 이름')
    fireEvent.click(screen.getByRole('button', { name: '되돌리기' }))
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: '되돌리기' }))

    await waitFor(() => expect(getNameInput().value).toBe('홍길동'))
})

test('저장하지 않은 이름이 있으면 링크로 떠나기 전에 묻는다', async () => {
    await renderPage()
    typeName('새 이름')
    fireEvent.click(screen.getByRole('link', { name: /storage/i }))

    expect(await screen.findByRole('alertdialog', { name: '저장하지 않고 나갈까요?' })).toBeDefined()
    expect(router.push).not.toHaveBeenCalled()
})
