import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import * as nextNavigation from 'next/navigation'
import { isValidElement, type ReactElement } from 'react'
import type { PostPage } from '@entities/trip/community/community.type'
import type { PublicProfile } from '@entities/trip/profile/profile.type'
import type { PublicTripCardPage } from '@entities/trip/trip/trip.type'
import { PAGE_NAV_TEXT } from '@shared/constants/page-nav-text'
import ko from '@shared/trip/messages/ko.json'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { mockNextIntl } from '@tests/support/next-intl'
import { HUB_POST, HUB_POST_PAGE, HUB_PROFILE } from '@tests/support/trip/hub-community'
import type { ProfilePageProps } from '@widgets/trip/profile/profile-page'

type Session = { user: { id: string; role: string } }

const EMPTY_TRIPS: PublicTripCardPage = { items: [], page: 1, pageSize: 20, total: 0, pageCount: 1 }
const EMPTY_POSTS: PostPage = { data: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 } }
const PROFILE: PublicProfile = { ...HUB_PROFILE, username: 'hyun.seok' }
const VIEWER_ID = 'viewer-1'

let session: Session | null = null
const readProfilePosts = mock(async () => HUB_POST_PAGE)
const readEmptyTrips = async () => EMPTY_TRIPS
const getProfileByUsername = async (username: string) => (username === PROFILE.username ? PROFILE : null)

mock.module('server-only', () => ({}))
mock.module('next/navigation', () => ({ ...nextNavigation, useRouter: () => ({ refresh: mock() }) }))
mock.module('@entities/trip/auth/session.server', () => ({ getServerSession: async () => session }))
mock.module('@entities/trip/profile/profile.server', () => ({
    getProfileByUsername,
    readProfilePosts,
    readProfileTrips: readEmptyTrips,
    readLikedTrips: readEmptyTrips,
}))
mock.module('@entities/trip/report/report.action', () => ({
    banReportedUserAction: mock(),
    banUserAction: mock(),
    dismissReportAction: mock(),
    hideReportTargetAction: mock(),
    reopenReportAction: mock(),
    restorePostAction: mock(),
    submitReportAction: mock(),
    unbanUserAction: mock(),
}))
mock.module('@entities/trip/community/community.action', () => ({
    updateCommentAction: mock(),
    acceptCommentAction: mock(),
    blockUserAction: mock(),
    createCommentAction: mock(),
    createPostAction: mock(),
    deleteCommentAction: mock(),
    deletePostAction: mock(),
    togglePostLikeAction: mock(),
    unblockUserAction: mock(),
    updatePostAction: mock(),
}))
mockNextIntl(ko)

const { ProfilePage } = await import('@widgets/trip/profile/profile-page')
const { default: UserProfilePage, generateMetadata } = await import('@app/sites/trip/[locale]/(shell)/u/[username]/page')

const createProps = (username: string, search: Record<string, string> = {}) => ({
    params: Promise.resolve({ locale: 'ko', username }),
    searchParams: Promise.resolve(search),
})
const renderPage = async (overrides: Partial<ProfilePageProps> = {}) =>
    render(await ProfilePage({ profile: PROFILE, username: 'hyun.seok', tab: 'posts', page: 1, viewer: null, ...overrides }), {
        wrapper: createQueryWrapper(new QueryClient()),
    })
const getHref = (name: string) => screen.getByRole('link', { name }).getAttribute('href')
const queryMenu = () => screen.queryByRole('button', { name: /현석/ })

beforeEach(() => {
    session = null
    readProfilePosts.mockClear()
})

describe('ProfilePage', () => {
    test('이름이 하나뿐인 h1 이고 포인트와 가입일을 보인다', async () => {
        await renderPage()

        expect(screen.getAllByRole('heading', { level: 1 }).map(({ textContent }) => textContent)).toEqual(['현석'])
        expect(screen.getByText('12')).toBeDefined()
        expect(screen.getByText('2026.01.05')).toBeDefined()
    })

    test('탭은 주소로 옮기고 지금 탭과 구역의 제목을 맞춘다', async () => {
        await renderPage({ tab: 'likes' })

        expect(getHref(ko.profile.tabs.posts)).toBe('/u/hyun.seok?tab=posts')
        expect(screen.getByRole('link', { name: ko.profile.tabs.likes }).getAttribute('aria-current')).toBe('page')
        expect(screen.getByRole('heading', { level: 2, name: ko.profile.sections.likes })).toBeDefined()
        expect(screen.getByText(ko.community.empty.likedTrip)).toBeDefined()
        expect(screen.getByRole('navigation', { name: ko.profile.tabs.aria }).className).toContain('print:hidden')
    })

    test('쪽 이동은 탭을 남긴다', async () => {
        readProfilePosts.mockResolvedValueOnce({ data: [HUB_POST], pagination: { page: 2, limit: 20, total: 45, totalPages: 3 } })
        await renderPage({ page: 2 })

        expect(getHref(PAGE_NAV_TEXT.ko.next)).toBe('/u/hyun.seok?tab=posts&page=3')
        expect(screen.getByText('전체 45건')).toBeDefined()
    })

    test('설정은 본인에게만, 신고와 차단 메뉴는 로그인한 남에게만 보인다', async () => {
        const guest = await renderPage()
        expect(queryMenu()).toBeNull()
        expect(screen.queryByRole('link', { name: ko.profile.settings.title })).toBeNull()
        guest.unmount()

        const owner = await renderPage({ viewer: { id: PROFILE.id, isAdmin: true } })
        expect(queryMenu()).toBeNull()
        expect(getHref(ko.profile.settings.title)).toBe('/settings/profile')
        owner.unmount()

        await renderPage({ viewer: { id: VIEWER_ID, isAdmin: false } })
        expect(queryMenu()).not.toBeNull()
        expect(screen.queryByRole('link', { name: ko.profile.settings.title })).toBeNull()
        expect(readProfilePosts).toHaveBeenLastCalledWith({ username: 'hyun.seok', page: 1 })
    })

    test('정지와 해제는 관리자가 볼 때만 메뉴에 보인다', async () => {
        const openMenu = () => {
            fireEvent.keyDown(screen.getByRole('button', { name: /현석/ }), { key: 'Enter' })
            return screen.getAllByRole('menuitem').map(({ textContent }) => textContent)
        }
        const { report, unban, block } = ko.community.moderation

        const member = await renderPage({ viewer: { id: VIEWER_ID, isAdmin: false } })
        expect(openMenu()).toEqual([report, block])
        member.unmount()

        const admin = await renderPage({ viewer: { id: VIEWER_ID, isAdmin: true } })
        expect(openMenu()).toEqual([report, block, ko.community.admin.suspend])
        admin.unmount()

        await renderPage({ profile: { ...PROFILE, isBanned: true }, viewer: { id: VIEWER_ID, isAdmin: true } })
        expect(openMenu()).toEqual([report, unban, block])
    })

    test('차단한 사람의 글 자리는 글이 없는 사람과 다르게 안내한다', async () => {
        readProfilePosts.mockResolvedValueOnce(EMPTY_POSTS)
        await renderPage({ profile: { ...PROFILE, isBlocked: true }, viewer: { id: VIEWER_ID, isAdmin: false } })

        expect(screen.getByText(ko.profile.blocked.description)).toBeDefined()
        expect(screen.queryByText(ko.community.empty.post)).toBeNull()
        expect(screen.getByRole('button', { name: ko.community.moderation.unblock })).toBeDefined()
    })
})

describe('UserProfilePage', () => {
    test('세션에서 보는 사람과 관리자인지를 정하고 잘못된 탭과 쪽은 기본값으로 읽는다', async () => {
        const readProps = async (search?: Record<string, string>) => {
            const page = await UserProfilePage(createProps('hyun.seok', search))
            if (!isValidElement<{ children: [ReactElement, ReactElement<ProfilePageProps>] }>(page)) throw new Error('화면이 없다')
            return page.props.children[1].props
        }
        expect(await readProps({ tab: 'x', page: 'x' })).toMatchObject({ viewer: null, tab: 'posts', page: 1 })

        session = { user: { id: VIEWER_ID, role: 'user' } }
        expect((await readProps()).viewer).toEqual({ id: VIEWER_ID, isAdmin: false })
        session = { user: { id: VIEWER_ID, role: 'admin' } }
        expect(await readProps({ tab: 'trips', page: '2' })).toMatchObject({ viewer: { isAdmin: true }, tab: 'trips', page: 2 })
    })

    test('없는 사용자는 404 이고 색인하지 않는다', async () => {
        await expect(UserProfilePage(createProps('nobody'))).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404')

        expect(await generateMetadata(createProps('nobody'))).toMatchObject({
            title: ko.metadata.profileNotFound.title,
            robots: { index: false, follow: false },
        })
        expect(await generateMetadata(createProps('hyun.seok'))).toMatchObject({ title: '현석', description: PROFILE.bio })
    })
})
