import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createTestAuthClient } from '@tests/support/create-test-auth-client'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

const GB = 1024 ** 3
const TIMESTAMP = '2026-01-01T00:00:00.000Z'
const USER = {
    id: 'user-1',
    email: 'member@example.com',
    name: '홍길동',
    image: null,
    roles: ['admin', 'user'],
    banned: false,
    banReason: null,
    banExpires: null,
    timezone: 'Asia/Seoul',
    storageQuotaBytes: 10 * GB,
    storageUsedBytes: 2 * GB,
    lastSessionAt: null,
    createdAt: TIMESTAMP,
    emailVerified: true,
    updatedAt: TIMESTAMP,
}

const refresh = mock()
const router = { push: mock(), refresh }
mock.module('next/navigation', () => ({ ...navigation, useRouter: () => router }))

const respondToAuth = mock<(path: string, body: unknown) => Promise<Response>>()
mock.module('@entities/auth/auth-client', () => ({ authClient: createTestAuthClient((path, body) => respondToAuth(path, body)) }))

const { UserSettingsForm } = await import('@widgets/gumyo/user-detail/user-settings-form.client')

const { showError } = setUpFakeToast()

type FormOptions = { user?: Partial<typeof USER>; isSelf?: boolean; canSetRoles?: boolean; canUpdateQuota?: boolean }

const createForm = ({ user, isSelf = false, canSetRoles = true, canUpdateQuota = true }: FormOptions = {}) => (
    <UserSettingsForm user={{ ...USER, ...user }} isSelf={isSelf} canSetRoles={canSetRoles} canUpdateQuota={canUpdateQuota}>
        {({ fields, saveBar }) => (
            <>
                {fields}
                {saveBar}
            </>
        )}
    </UserSettingsForm>
)

const renderForm = (options?: FormOptions) => render(createForm(options), { wrapper: createQueryWrapper(new QueryClient()) })

const getAmount = () => screen.getByRole<HTMLInputElement>('textbox', { name: '저장 한도' })
const getRole = (name: RegExp) => screen.getByRole('checkbox', { name })
const typeAmount = (value: string) => fireEvent.change(getAmount(), { target: { value } })
const submit = () => {
    const form = document.querySelector('form')
    if (form) fireEvent.submit(form)
}
const confirmWith = async (name: string) => fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name }))

beforeEach(() => {
    refresh.mockClear()
    respondToAuth.mockReset()
    respondToAuth.mockImplementation(async () => Response.json({ user: { id: USER.id } }))
})

afterEach(() => mock.restore())

describe('저장 한도', () => {
    test.each([
        ['', '저장 한도를 입력하세요.'],
        ['-1', '0 이상으로 입력하세요.'],
        ['많이', '숫자로 입력하세요.'],
    ])('"%s" 는 보내지 않고 칸 아래에 이유를 보인다', async (amount, message) => {
        const calls = stubHub(() => createDataResponse(USER))
        renderForm()
        typeAmount(amount)
        submit()

        expect(await screen.findByText(message)).toBeTruthy()
        expect(screen.getByText('입력 확인 필요')).toBeTruthy()
        await waitFor(() => expect(document.activeElement === getAmount()).toBe(true))
        expect(calls).toEqual([])

        typeAmount('20')
        await waitFor(() => expect(screen.queryByText(message) === null).toBe(true))
    })

    test('한도만 바꾸면 한도만 보낸다', async () => {
        const calls = stubHub(() => createDataResponse(USER))
        renderForm()
        typeAmount('1')

        expect(screen.getByText(/이미 쓴 양보다 작아/)).toBeTruthy()
        submit()
        await screen.findByText(/^저장됨/)
        expect(calls.map(({ method, body }) => ({ method, body }))).toEqual([{ method: 'PATCH', body: { storageQuotaBytes: GB } }])
        expect(respondToAuth).not.toHaveBeenCalled()
    })
})

describe('역할', () => {
    test('관리자가 아닌 역할은 묻지 않고 역할만 보낸다', async () => {
        const calls = stubHub(() => createDataResponse(USER))
        renderForm()
        fireEvent.click(getRole(/편집자/))
        submit()

        await screen.findByText(/^저장됨/)
        expect(respondToAuth.mock.calls[0]?.[1]).toEqual({ userId: 'user-1', role: ['admin', 'user', 'editor'] })
        expect(calls).toEqual([])
    })

    test('하나도 고르지 않으면 보내지 않는다', async () => {
        renderForm({ user: { roles: ['user'] } })
        fireEvent.click(getRole(/사용자/))
        submit()

        expect(await screen.findByText('역할을 하나 이상 고르세요.')).toBeTruthy()
        expect(respondToAuth).not.toHaveBeenCalled()
    })

    test('관리자를 줄 때 다시 묻고, 취소하면 보내지 않는다', async () => {
        renderForm({ user: { roles: ['user'] } })
        fireEvent.click(getRole(/관리자/))
        submit()

        expect(await screen.findByText('관리자 권한을 줄까요?')).toBeTruthy()
        await confirmWith('취소')
        await waitFor(() => expect(screen.queryByRole('alertdialog') === null).toBe(true))
        expect(respondToAuth).not.toHaveBeenCalled()
        expect(screen.getByText('저장 안 된 변경')).toBeTruthy()
    })

    test('마지막 관리자는 거절되고 고른 것이 남는다', async () => {
        respondToAuth.mockImplementation(async () => Response.json({ code: 'LAST_ADMIN' }, { status: 409 }))
        renderForm()
        fireEvent.click(getRole(/관리자/))
        submit()
        await confirmWith('권한 빼기')

        await waitFor(() => expect(showError).toHaveBeenCalledWith('마지막 관리자의 권한은 뺄 수 없습니다.'))
        expect(await screen.findByText('저장 실패')).toBeTruthy()
        await waitFor(() => expect(screen.queryByRole('alertdialog') === null).toBe(true))
        expect(getRole(/관리자/).getAttribute('aria-checked')).toBe('false')
    })

    test('자기 관리자 권한을 빼면 다른 문구로 묻고 화면을 다시 확인한다', async () => {
        renderForm({ isSelf: true })
        fireEvent.click(getRole(/관리자/))
        submit()

        expect(await screen.findByText(/저장하면 이 화면을 더 볼 수 없습니다/)).toBeTruthy()
        await confirmWith('권한 빼기')
        await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1))
    })
})

describe('함께 저장', () => {
    test('역할이 되고 한도가 실패하면 한도만 바뀐 채로 남는다', async () => {
        const calls = stubHub(() => createErrorResponse(500, 'INTERNAL_ERROR', 'failed'))
        const { rerender } = renderForm()
        fireEvent.click(getRole(/편집자/))
        typeAmount('20')
        submit()

        await screen.findByText('저장 실패')
        rerender(createForm({ user: { roles: ['admin', 'editor', 'user'] } }))
        expect(getAmount().value).toBe('20')
        submit()
        await waitFor(() => expect(calls).toHaveLength(2))
        expect(respondToAuth).toHaveBeenCalledTimes(1)
    })

    test('자기 관리자 권한은 한도가 저장되지 않으면 빼지 않는다', async () => {
        stubHub(() => createErrorResponse(500, 'INTERNAL_ERROR', 'failed'))
        renderForm({ isSelf: true })
        fireEvent.click(getRole(/관리자/))
        typeAmount('20')
        submit()
        await confirmWith('권한 빼기')

        await screen.findByText('저장 실패')
        expect(respondToAuth).not.toHaveBeenCalled()
        expect(refresh).not.toHaveBeenCalled()
    })
})

test('고치지 않은 칸은 새로 읽은 값을 따라간다', () => {
    const { rerender } = renderForm()
    typeAmount('20')
    rerender(createForm({ user: { roles: ['user'], storageQuotaBytes: 5 * GB } }))

    expect(getRole(/관리자/).getAttribute('aria-checked')).toBe('false')
    expect(getAmount().value).toBe('20')
})

test('바꿀 권한이 없으면 저장 막대가 없고 칸이 잠긴다', () => {
    renderForm({ canSetRoles: false, canUpdateQuota: false })

    expect(screen.queryByRole('button', { name: '저장' })).toBeNull()
    expect(getAmount().disabled).toBe(true)
})
