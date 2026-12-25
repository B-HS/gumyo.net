import { expect, mock, test } from 'bun:test'
import { isValidElement } from 'react'
import ko from '@shared/trip/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'
import '@tests/support/trip/community-repository-mock'

let session: { user: { id: string } } | null = null

mockNextIntl(ko)
mock.module('@entities/trip/auth/session.server', () => ({ getServerSession: async () => session }))
mock.module('@shared/trip/server/env', () => ({ getEnv: () => ({}) }))

const { default: HomePage } = await import('@app/sites/trip/[locale]/(shell)/page')
const { CommunityHome } = await import('@widgets/trip/community/community-home')

test('로그인하면 커뮤니티 홈을, 아니면 소개를 그린다', async () => {
    const intro = await HomePage()
    expect(isValidElement(intro) && intro.type === CommunityHome).toBe(false)

    session = { user: { id: 'viewer-1' } }
    const home = await HomePage()
    expect(home.type).toBe(CommunityHome)
    expect(home.props).toEqual({ viewerId: 'viewer-1' })
})
