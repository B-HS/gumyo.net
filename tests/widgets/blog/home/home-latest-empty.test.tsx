import { expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, render, screen } from '@testing-library/react'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'

const getSession = mock()

mock.module('@entities/auth/auth-client', () => ({ authClient: { getSession } }))

const { HomeLatestEmpty } = await import('@widgets/blog/home/home-latest-empty.client')

test.each([
    ['admin', true],
    ['editor', false],
    ['guest', false],
])('글이 없을 때 %s 에게 첫 글 쓰기 단추를 보일지 정한다', async (role, isShown) => {
    const user = { id: 'user-1', name: '김하늘', email: 'haneul@example.com', image: null, role }
    getSession.mockResolvedValue({ data: role === 'guest' ? null : { user }, error: null })
    await act(async () => render(<HomeLatestEmpty />, { wrapper: createQueryWrapper(new QueryClient()) }))

    expect(screen.getByText('아직 공개된 글이 없습니다')).toBeTruthy()
    if (isShown) expect((await screen.findByRole('link', { name: '첫 글 쓰기' })).getAttribute('href')).toBe('/write')
    else {
        await act(async () => new Promise((resolve) => setTimeout(resolve, 50)))
        expect(getSession).toHaveBeenCalled()
        expect(screen.queryByRole('link')).toBeNull()
    }
})
