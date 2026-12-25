import { afterAll, expect, mock, test } from 'bun:test'
import ko from '@shared/iidx-rank/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

const PROFILE = {
    handle: 'player',
    name: '홍길동',
    bio: '',
    avatarUrl: '/api/files/avatar/a.png',
    isPublic: true,
    followerCount: 0,
    followingCount: 0,
    playedCount: 0,
    isOwner: false,
    isFollowing: false,
    eamusement: null,
}
const NOT_FOUND = new Error('NOT_FOUND')

const getProfile = mock<(handle: string, viewerId: string | null) => Promise<typeof PROFILE | null>>()

mockNextIntl(ko)
mock.module('server-only', () => ({}))
mock.module('next/navigation', () => ({
    notFound: () => {
        throw NOT_FOUND
    },
}))
mock.module('@entities/iidx-rank/auth/auth.server', () => ({ getSession: async () => ({ user: { id: 'viewer' } }) }))
mock.module('@entities/iidx-rank/profile/profile.server', () => ({ getProfile, getProfileRecords: async () => ({ records: [] }) }))
mock.module('@widgets/iidx-rank/user-page/user-page', () => ({ UserPage: () => null }))

const { default: UserPageRoute, generateMetadata } = await import('@app/sites/iidx-rank/[locale]/(shell)/u/[handle]/page')

const open = (handle: string) => ({ params: Promise.resolve({ locale: 'ko', handle }) })

afterAll(() => mock.restore())

test('볼 수 없는 프로필과 틀린 핸들은 찾을 수 없음으로 답한다', async () => {
    getProfile.mockImplementation(async () => null)

    await expect(Promise.resolve(UserPageRoute(open('hidden')))).rejects.toBe(NOT_FOUND)
    getProfile.mockClear()
    await expect(Promise.resolve(UserPageRoute(open('Player')))).rejects.toBe(NOT_FOUND)
    expect(getProfile).not.toHaveBeenCalled()
    expect(await generateMetadata(open('hidden'))).toEqual({ title: ko.profile.pageTitle, robots: { index: false, follow: true } })
})

test('화면은 보는 사람으로, 메타데이터는 비로그인으로 읽는다', async () => {
    getProfile.mockImplementation(async () => PROFILE)
    getProfile.mockClear()

    await UserPageRoute(open('player'))
    const metadata = await generateMetadata(open('player'))

    expect(getProfile.mock.calls).toEqual([
        ['player', 'viewer'],
        ['player', null],
    ])
    expect(metadata).toMatchObject({
        title: '홍길동 (@player)',
        description: ko.seo.profileFallbackDescription.replace('{name}', '홍길동').replace('{handle}', 'player'),
        openGraph: { type: 'profile', username: 'player' },
        twitter: { card: 'summary' },
    })
})
