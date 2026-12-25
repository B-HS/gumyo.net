import { beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import { QUERY_KEY } from '@shared/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'

const getSession = mock<() => Promise<{ data: unknown; error: null }>>()

mock.module('@entities/auth/auth-client', () => ({ authClient: { getSession } }))

const { StartLink } = await import('@widgets/calendar/start-link/start-link')

const USER = { id: 'user-1', name: '김하늘', email: 'sky@example.com' }

const renderLink = () => {
    const queryClient = new QueryClient()
    render(<StartLink className='start'>무료로 시작</StartLink>, { wrapper: createQueryWrapper(queryClient) })
    return queryClient
}
const readLink = () => screen.getByRole('link', { name: '무료로 시작' })

beforeEach(() => {
    getSession.mockReset()
})

test('로그인했으면 달력으로 간다', async () => {
    getSession.mockResolvedValue({ data: { user: USER }, error: null })
    renderLink()

    await waitFor(() => expect(readLink().getAttribute('href')).toBe('/calendar'))
    expect(readLink().className).toBe('start')
})

test('비로그인이면 로그인 화면으로 간다', async () => {
    getSession.mockResolvedValue({ data: null, error: null })
    const queryClient = renderLink()

    await waitFor(() => expect(queryClient.getQueryData(QUERY_KEY.AUTH.SESSION)).toBeNull())
    expect(readLink().getAttribute('href')).toBe('/login')
})
