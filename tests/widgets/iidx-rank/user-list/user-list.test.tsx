import { afterEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { fireEvent, render, screen, within } from '@testing-library/react'
import type { ComponentProps, FC } from 'react'
import { USER_LIST_PAGE_SIZE, type UserList as UserListData } from '@entities/iidx-rank/profile/profile.dto'
import { PAGE_NAV_TEXT } from '@shared/constants/page-nav-text'
import ko from '@shared/iidx-rank/messages/ko.json'
import { createPagination } from '@tests/support/create-pagination'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, createErrorResponse } from '@tests/support/stub-hub'

const LinkStub: FC<ComponentProps<'a'>> = (props) => <a {...props} />

const request = mock<(input: RequestInfo | URL, init?: RequestInit) => Promise<Response>>()
const originalFetch = globalThis.fetch

mockNextIntl(ko)
mock.module('@shared/i18n/navigation', () => ({ Link: LinkStub }))

const { UserList } = await import('@widgets/iidx-rank/user-list/user-list')

const TOTAL = USER_LIST_PAGE_SIZE + 1

const createUserList = (page: number, total: number): UserListData => {
    const count = Math.max(Math.min(total - (page - 1) * USER_LIST_PAGE_SIZE, USER_LIST_PAGE_SIZE), 0)
    const users = Array.from({ length: count }, (_, index) => ({
        handle: `player_${index}`,
        name: `이름 ${index}`,
        avatarUrl: null,
        updatedAt: '2026-12-25T00:30:00.000Z',
    }))

    return { users, pagination: createPagination({ page, limit: USER_LIST_PAGE_SIZE, total }) }
}

const renderList = (page: number) => {
    globalThis.fetch = Object.assign(request, { preconnect: () => undefined })
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(<UserList page={page} />, { wrapper: createQueryWrapper(queryClient) })
}

afterEach(() => {
    request.mockReset()
    globalThis.fetch = originalFetch
})

describe('사용자 목록', () => {
    test('불러오는 동안에도 제목을 보이고, 불러오면 행이 프로필로 가고 다음 쪽으로 갈 수 있다', async () => {
        request.mockImplementation(async () => createDataResponse(createUserList(1, TOTAL)))
        renderList(1)

        expect(screen.getByRole('status', { name: ko.social.usersLoading })).toBeDefined()
        expect(screen.getByRole('heading', { name: ko.navigation.users })).toBeDefined()

        const rows = within(await screen.findByRole('list', { name: ko.navigation.users })).getAllByRole('listitem')
        expect(rows).toHaveLength(USER_LIST_PAGE_SIZE)
        expect(within(rows[0]).getByRole('link', { name: '이름 0' }).getAttribute('href')).toBe('/u/player_0')
        expect(rows[0].textContent).toContain('@player_0')
        expect(rows[0].textContent).toContain(`${ko.social.usersUpdatedAt}2026.12.25 09:30`)
        expect(screen.getByRole('link', { name: PAGE_NAV_TEXT.ko.next }).getAttribute('href')).toBe('/users?page=2')
        expect(request.mock.calls.map(([input]) => String(input))).toEqual(['/api/users?page=1'])
    })

    test('사용자가 없으면 기록을 남기는 방법을 안내하고 쪽 이동을 그리지 않는다', async () => {
        request.mockImplementation(async () => createDataResponse(createUserList(1, 0)))
        renderList(1)

        expect(await screen.findByText(ko.social.usersEmptyTitle)).toBeDefined()
        expect(screen.queryByRole('link', { name: ko.social.usersFirstPage })).toBeNull()
        expect(screen.queryByRole('navigation', { name: ko.social.usersPaginationLabel })).toBeNull()
    })

    test('범위를 넘은 쪽은 첫 쪽으로 보내고 지금 쪽으로 표시한 번호가 없다', async () => {
        request.mockImplementation(async () => createDataResponse(createUserList(9, TOTAL)))
        renderList(9)

        expect(await screen.findByText(ko.social.usersPageEmptyTitle)).toBeDefined()
        expect(screen.getByRole('link', { name: ko.social.usersFirstPage }).getAttribute('href')).toBe('/users')
        const nav = screen.getByRole('navigation', { name: ko.social.usersPaginationLabel })
        expect(nav.querySelector('[aria-current]')).toBeNull()
        expect(within(nav).getByRole('link', { name: PAGE_NAV_TEXT.ko.previous })).toBeDefined()
    })

    test('불러오지 못하면 다시 시도할 수 있다', async () => {
        request.mockImplementationOnce(async () => createErrorResponse(503, 'USERS_UNAVAILABLE', '실패'))
        request.mockImplementation(async () => createDataResponse(createUserList(1, 1)))
        renderList(1)

        expect((await screen.findByRole('alert')).textContent).toContain(ko.social.usersLoadErrorTitle)
        fireEvent.click(screen.getByRole('button', { name: ko.common.retry }))
        expect(await screen.findByRole('link', { name: '이름 0' })).toBeDefined()
    })
})
