import { beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { ApiToken } from '@entities/trip/developer-api/token.validate'
import common from '@shared/messages/common/ko.json'
import ko from '@shared/trip/messages/ko.json'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(ko)
const { showSuccess, showError } = setUpFakeToast()

const { DeveloperApiSettings } = await import('@widgets/trip/developer-api/developer-api-settings')

const labels = ko.developerApi
const SECRET = 'trip_pat_sample-secret'
const ACTIVE: ApiToken = {
    id: 'active',
    tokenPrefix: 'trip_pat_aaaa',
    tokenLast4: 'zzzz',
    label: '일정 도우미',
    scopes: ['trips:read'],
    expiresAt: null,
    revokedAt: null,
}
const EXPIRED: ApiToken = { ...ACTIVE, id: 'expired', label: '지난 토큰', expiresAt: '2020-01-01T23:59:59.000Z' }
const REVOKED: ApiToken = { ...ACTIVE, id: 'revoked', label: '버린 토큰', revokedAt: '2026-01-01T00:00:00.000Z' }

const respond = mock<(method: string, path: string, body: unknown) => Response>()
const writeText = mock<(text: string) => Promise<void>>()

spyOn(globalThis, 'fetch').mockImplementation(
    Object.assign(
        async (input: string | URL | Request, init?: RequestInit) =>
            respond(init?.method ?? 'GET', String(input), typeof init?.body === 'string' ? JSON.parse(init.body) : undefined),
        { preconnect: () => {} },
    ),
)
Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })

const succeedWith = (data: unknown) => Response.json({ success: true, data })

const failWith = (message?: string) => Response.json({ success: false, error: { code: 'VALIDATION_ERROR', message } }, { status: 400 })

const renderSettings = (initialTokens: ApiToken[] = []) => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } })
    render(<DeveloperApiSettings userId='user-1' initialTokens={initialTokens} />, { wrapper: createQueryWrapper(queryClient) })
    return queryClient
}

const issue = () => {
    fireEvent.change(screen.getByLabelText(labels.label), { target: { value: ' 새 토큰 ' } })
    fireEvent.click(screen.getByRole('button', { name: labels.create }))
}

const findRow = (label: string) => within(screen.getByText(label).closest('li') ?? document.body)

const openRevokeDialog = () => {
    fireEvent.click(findRow(ACTIVE.label).getByRole('button'))
    return within(screen.getByRole('alertdialog', { name: labels.revokeTitle }))
}

beforeEach(() => {
    respond.mockReset()
    writeText.mockReset()
})

describe('DeveloperApiSettings', () => {
    test('토큰 설정 화면에서 API 문서 링크를 제공한다', () => {
        renderSettings()

        expect(screen.getByRole('link', { name: labels.viewDocs }).getAttribute('href')).toBe('/developers')
        expect(screen.getByText(labels.empty)).toBeTruthy()
    })

    test('상태를 셋으로 나누고 폐기한 토큰에는 폐기 버튼이 없다', () => {
        renderSettings([ACTIVE, EXPIRED, REVOKED])

        expect(findRow(ACTIVE.label).getByText(labels.active)).toBeTruthy()
        expect(findRow(EXPIRED.label).getByText(labels.expired)).toBeTruthy()
        expect(findRow(EXPIRED.label).queryByRole('button')).not.toBeNull()
        expect(findRow(REVOKED.label).getByText(labels.revoked)).toBeTruthy()
        expect(findRow(REVOKED.label).queryByRole('button')).toBeNull()
    })

    test('이름이 비면 보내지 않고, 권한이 없으면 만들기가 막힌다', async () => {
        renderSettings()
        const create = screen.getByRole('button', { name: labels.create })

        fireEvent.click(create)
        expect((await screen.findByRole('alert')).textContent).toBe(ko.error.invalidApiTokenLabel)
        fireEvent.click(screen.getByRole('checkbox', { name: labels.read }))

        expect(create.hasAttribute('disabled')).toBe(true)
        expect(respond).not.toHaveBeenCalled()
    })

    test('만든 토큰은 복사에 실패해도 남고 닫으면 사라지며 캐시에 들어가지 않는다', async () => {
        respond.mockImplementation((method) => succeedWith(method === 'POST' ? { ...ACTIVE, token: SECRET } : { items: [ACTIVE] }))
        writeText.mockRejectedValueOnce(new Error('denied')).mockResolvedValueOnce()
        const queryClient = renderSettings()
        issue()

        await screen.findByText(ACTIVE.label)
        expect(respond.mock.calls[0]).toEqual(['POST', '/api/developer-tokens', { label: '새 토큰', scopes: ['trips:read'], expiresAt: null }])
        const cached = [...queryClient.getQueryCache().getAll(), ...queryClient.getMutationCache().getAll()].map(({ state }) => state)
        expect(JSON.stringify(cached)).not.toContain(SECRET)

        fireEvent.click(screen.getByRole('button', { name: labels.copy }))
        await waitFor(() => expect(showError.mock.calls).toEqual([[ko.common.copyFailed]]))
        expect(showSuccess).not.toHaveBeenCalled()
        expect(screen.getByText(SECRET)).toBeTruthy()

        fireEvent.click(screen.getByRole('button', { name: labels.copy }))
        await waitFor(() => expect(showSuccess.mock.calls).toEqual([[labels.copied]]))
        expect(screen.getByText(SECRET)).toBeTruthy()

        fireEvent.click(screen.getByRole('button', { name: '닫기' }))
        expect(screen.queryByText(SECRET)).toBeNull()
    })

    test('발급 실패는 서버의 이유를 보이고, 목록만 못 읽으면 토큰을 보인 채 따로 알린다', async () => {
        respond.mockImplementationOnce(() => failWith('error.apiTokenLimit'))
        renderSettings()
        issue()
        expect(await screen.findByText(ko.error.apiTokenLimit)).toBeTruthy()

        respond.mockImplementation((method) => (method === 'POST' ? succeedWith({ ...ACTIVE, token: SECRET }) : failWith()))
        fireEvent.click(screen.getByRole('button', { name: labels.create }))

        expect(await screen.findByText(labels.loadFailed)).toBeTruthy()
        expect(screen.getByText(SECRET)).toBeTruthy()
        expect(screen.queryByText(labels.error)).toBeNull()
    })

    test('폐기는 확인 창에서 눌러야 보내고 실패하면 창이 남는다', async () => {
        const logError = spyOn(console, 'error').mockImplementation(() => {})
        renderSettings([ACTIVE])

        fireEvent.click(openRevokeDialog().getByRole('button', { name: common.cancel }))
        await waitFor(() => expect(screen.queryAllByRole('alertdialog').length).toBe(0))
        expect(respond).not.toHaveBeenCalled()

        respond.mockImplementationOnce(() => failWith('error.apiTokenNotFound'))
        const dialog = openRevokeDialog()
        expect(dialog.getByText(ACTIVE.label)).toBeTruthy()
        fireEvent.click(dialog.getByRole('button', { name: labels.revoke }))
        await waitFor(() => expect(showError.mock.calls).toEqual([[ko.error.apiTokenNotFound]]))
        expect(screen.getByRole('alertdialog')).toBeTruthy()

        respond.mockImplementation((method) =>
            succeedWith(method === 'DELETE' ? { revoked: true } : { items: [{ ...ACTIVE, revokedAt: REVOKED.revokedAt }] }),
        )
        await waitFor(() => expect(dialog.getByRole('button', { name: labels.revoke }).hasAttribute('aria-disabled')).toBe(false))
        fireEvent.click(dialog.getByRole('button', { name: labels.revoke }))

        await waitFor(() => expect(screen.queryAllByRole('alertdialog').length).toBe(0))
        expect(respond.mock.calls.at(-2)?.slice(0, 2)).toEqual(['DELETE', '/api/developer-tokens/active'])
        expect(findRow(ACTIVE.label).getByText(labels.revoked)).toBeTruthy()
        logError.mockRestore()
    })
})
