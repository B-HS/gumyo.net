import { beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { QUERY_KEY } from '@shared/query/query-key'
import { PRIVACY_VERSION, TERMS_VERSION } from '@shared/trip/constants/legal'
import ko from '@shared/trip/messages/ko.json'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { mockNextIntl } from '@tests/support/next-intl'

const labels = ko.auth.welcome
const router = { push: mock(), refresh: mock() }
const welcomeAction = mock<(input: unknown) => Promise<unknown>>()

mockNextIntl(ko)
mock.module('next/navigation', () => ({ ...navigation, useRouter: () => router }))
mock.module('@entities/trip/auth/welcome.action', () => ({ welcomeAction }))

const { WelcomeWidget } = await import('@widgets/trip/auth/welcome-widget')

const renderWidget = () => {
    const queryClient = new QueryClient()
    render(<WelcomeWidget nextPath='/en/trips/1' />, { wrapper: createQueryWrapper(queryClient) })
    return queryClient
}

const fillAndSubmit = () => {
    fireEvent.change(screen.getByLabelText(labels.usernameLabel), { target: { value: 'haneul' } })
    screen.getAllByRole('checkbox').forEach((checkbox) => fireEvent.click(checkbox))
    fireEvent.click(screen.getByRole('button', { name: labels.submit }))
}

beforeEach(() => {
    Object.values(router).forEach((method) => method.mockReset())
    welcomeAction.mockReset()
})

test('화면이 보인 약관의 버전을 보내고 가려던 화면으로 간다', async () => {
    welcomeAction.mockResolvedValue({ success: true, data: { username: 'haneul' } })
    const queryClient = renderWidget()
    queryClient.setQueryData(QUERY_KEY.AUTH.SESSION, null)
    fillAndSubmit()

    await waitFor(() => expect(router.push.mock.calls).toEqual([['/en/trips/1']]))
    expect(welcomeAction.mock.calls).toEqual([[{ username: 'haneul', termsVersion: TERMS_VERSION, privacyVersion: PRIVACY_VERSION }]])
    expect(queryClient.getQueryState(QUERY_KEY.AUTH.SESSION)?.isInvalidated).toBe(true)
})

test.each([
    [400, 'error.usernameTaken', ko.error.usernameTaken],
    [400, 'auth.errors.CONSENT_VERSION_MISMATCH', ko.auth.errors.CONSENT_VERSION_MISMATCH],
    [429, 'error.rateLimited', ko.error.rateLimited],
])('%d %s 는 이유를 알리고 입력을 남긴다', async (status, message, text) => {
    welcomeAction.mockResolvedValue({ success: false, error: { code: 'VALIDATION_ERROR', message, status } })
    renderWidget()
    fillAndSubmit()

    expect((await screen.findByRole('alert')).textContent).toBe(text)
    expect(screen.getByLabelText(labels.usernameLabel)).toHaveProperty('value', 'haneul')
    expect(router.push).not.toHaveBeenCalled()
})
