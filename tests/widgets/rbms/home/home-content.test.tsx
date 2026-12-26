import { expect, mock, test } from 'bun:test'
import { isValidElement } from 'react'

let session: { user: { id: string; loginId: string | null } } | null = null
const GuestHome = () => null
const MemberHome = () => null

mock.module('next/server', () => ({ connection: async () => {} }))
mock.module('@entities/rbms/auth/session.server', () => ({ getSession: async () => session }))
mock.module('@widgets/rbms/home/guest-home', () => ({ GuestHome }))
mock.module('@widgets/rbms/home/member-home', () => ({ MemberHome }))

const { HomeContent } = await import('@widgets/rbms/home/home-content')

const readHome = async () => {
    const element = await HomeContent()
    return isValidElement(element) ? { type: element.type, props: element.props } : null
}

test('게임 계정이 있는 사람만 대시보드를 본다', async () => {
    session = { user: { id: 'user-1', loginId: 'alice' } }

    expect(await readHome()).toEqual({ type: MemberHome, props: { userId: 'user-1', loginId: 'alice' } })
})

test.each([
    ['비로그인인 사람', null],
    ['게임 계정이 없는 사람', { user: { id: 'user-1', loginId: null } }],
])('%s은 공개 홈을 본다', async (_name, current) => {
    session = current

    expect((await readHome())?.type).toBe(GuestHome)
})
