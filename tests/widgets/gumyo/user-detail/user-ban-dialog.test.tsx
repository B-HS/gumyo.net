import { beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { toBanSeconds, userBanFormSchema } from '@widgets/gumyo/user-detail/user-ban-dialog.schema'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createTestAuthClient } from '@tests/support/create-test-auth-client'
import { setUpFakeToast } from '@tests/support/fake-toast'

const SECONDS_PER_DAY = 86_400

const respondToAuth = mock<(path: string, body: unknown) => Promise<Response>>()
mock.module('@entities/auth/auth-client', () => ({ authClient: createTestAuthClient((path, body) => respondToAuth(path, body)) }))

const { UserBanDialog } = await import('@widgets/gumyo/user-detail/user-ban-dialog.client')

const { showError } = setUpFakeToast()

const renderDialog = (activeSessionCount?: number) => {
    const onOpenChange = mock()
    render(
        <UserBanDialog
            open
            user={{ id: 'user-1', email: 'member@example.com' }}
            activeSessionCount={activeSessionCount}
            onOpenChange={onOpenChange}
        />,
        { wrapper: createQueryWrapper(new QueryClient()) },
    )
    return onOpenChange
}

const submit = () => fireEvent.click(screen.getByRole('button', { name: '차단' }))

beforeEach(() => {
    respondToAuth.mockReset()
    respondToAuth.mockImplementation(async () => Response.json({ user: { id: 'user-1' } }))
})

test('기기 수를 알리고 사유와 기간을 초로 보낸 뒤 닫는다', async () => {
    const onOpenChange = renderDialog(3)
    expect(screen.getByText(/로그인된 기기 3대/)).toBeTruthy()

    fireEvent.change(screen.getByRole('textbox', { name: '사유' }), { target: { value: ' 광고 ' } })
    fireEvent.click(screen.getByRole('radio', { name: '30일' }))
    submit()

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
    expect(respondToAuth.mock.calls[0]?.[1]).toEqual({ userId: 'user-1', banReason: '광고', banExpiresIn: 30 * SECONDS_PER_DAY })
})

test('무기한은 기간을 보내지 않는다', async () => {
    renderDialog()
    fireEvent.click(screen.getByRole('radio', { name: '무기한' }))
    submit()

    await waitFor(() => expect(respondToAuth).toHaveBeenCalledTimes(1))
    expect(respondToAuth.mock.calls[0]?.[1]).not.toHaveProperty('banExpiresIn')
})

test('날짜를 고르지 않으면 보내지 않는다', async () => {
    renderDialog()
    fireEvent.click(screen.getByRole('radio', { name: '날짜 지정' }))
    submit()

    expect(await screen.findByText('날짜를 고르세요.')).toBeTruthy()
    expect(respondToAuth).not.toHaveBeenCalled()
})

test('거절되면 이유를 알리고 입력을 남긴다', async () => {
    respondToAuth.mockImplementation(async () => Response.json({ code: 'LAST_ADMIN' }, { status: 409 }))
    const onOpenChange = renderDialog()
    fireEvent.change(screen.getByRole('textbox', { name: '사유' }), { target: { value: '광고' } })
    submit()

    await waitFor(() => expect(showError).toHaveBeenCalledWith('마지막 관리자는 차단할 수 없습니다.'))
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(screen.getByRole<HTMLTextAreaElement>('textbox', { name: '사유' }).value).toBe('광고')
})

test('고른 날은 한국 시각으로 그날 끝까지다', () => {
    const now = Date.parse('2026-12-25T14:00:00Z')

    expect(toBanSeconds({ period: 'date', date: '2026-12-25' }, now)).toBe(3600)
    expect(toBanSeconds({ period: 'date', date: '2026-12-26' }, now)).toBe(3600 + SECONDS_PER_DAY)
})

test('지난 날짜는 받지 않는다', () => {
    const result = userBanFormSchema.safeParse({ reason: '', period: 'date', date: '2020-01-01' })

    expect(result.error?.issues[0]).toMatchObject({ path: ['date'], message: '지난 날짜는 고를 수 없습니다.' })
})
