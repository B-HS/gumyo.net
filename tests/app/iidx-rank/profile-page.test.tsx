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

const getProfile = mock<(handle: string) => Promise<typeof PROFILE | null>>()
const getPublicProfile = mock<(handle: string) => Promise<typeof PROFILE | null>>()

mockNextIntl(ko)
mock.module('next/navigation', () => ({
    notFound: () => {
        throw NOT_FOUND
    },
}))
mock.module('@entities/iidx-rank/auth/session.server', () => ({ readSession: async () => ({ user: { id: 'viewer' } }) }))
mock.module('@entities/iidx-rank/profile/profile.server', () => ({
    getProfile,
    getPublicProfile,
    getProfileRecords: async () => ({ records: [] }),
}))
mock.module('@widgets/iidx-rank/user-page/user-page', () => ({ UserPage: () => null }))

const { default: UserPageRoute, generateMetadata } = await import('@app/sites/iidx-rank/[locale]/(shell)/u/[handle]/page')

const open = (handle: string) => ({ params: Promise.resolve({ locale: 'ko', handle }) })

afterAll(() => mock.restore())

test('볼 수 없는 프로필은 찾을 수 없음으로 답한다', async () => {
    getProfile.mockImplementation(async () => null)
    getPublicProfile.mockImplementation(async () => null)

    await expect(Promise.resolve(UserPageRoute(open('hidden')))).rejects.toBe(NOT_FOUND)
    expect(await generateMetadata(open('hidden'))).toEqual({ title: ko.profile.pageTitle, robots: { index: false, follow: true } })
})

test('화면은 보는 사람으로, 메타데이터는 비로그인으로 읽는다', async () => {
    getProfile.mockImplementation(async () => PROFILE)
    getPublicProfile.mockImplementation(async () => PROFILE)
    getProfile.mockClear()
    getPublicProfile.mockClear()

    await UserPageRoute(open('player'))
    const metadata = await generateMetadata(open('player'))

    expect(getProfile.mock.calls).toEqual([['player']])
    expect(getPublicProfile.mock.calls).toEqual([['player']])
    expect(metadata).toMatchObject({
        title: '홍길동 (@player)',
        description: ko.seo.profileFallbackDescription.replace('{name}', '홍길동').replace('{handle}', 'player'),
        openGraph: { type: 'profile', username: 'player' },
        twitter: { card: 'summary' },
    })
})
