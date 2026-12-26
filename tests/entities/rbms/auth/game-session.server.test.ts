import { beforeEach, expect, mock, test } from 'bun:test'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const USER = { id: 'user-1', name: '홍길동', email: null, image: null, role: 'user' }
const requireUser = mock()
const redirect = mock((target: { href: string; locale: string }) => {
    throw new Error(`${target.locale} ${target.href}`)
})

mock.module('next-intl/server', () => ({ getLocale: async () => 'ja' }))
mock.module('@entities/rbms/auth/session.server', () => ({ requireUser }))
mock.module('@shared/i18n/navigation', () => ({ redirect, getPathname: ({ href, locale }: { href: string; locale: string }) => `/${locale}${href}` }))

const { requireGameUser } = await import('@entities/rbms/auth/game-session.server')

beforeEach(() => {
    requireUser.mockReset()
})

test('게임 계정이 있으면 그 사용자를 돌려준다', async () => {
    requireUser.mockResolvedValue({ ...USER, loginId: 'hong' })

    expect((await requireGameUser('/ai')).loginId).toBe('hong')
    expect(requireUser).toHaveBeenCalledWith('/ai')
})

test('게임 계정이 없으면 돌아올 주소와 함께 연결 화면으로 보낸다', async () => {
    requireUser.mockResolvedValue({ ...USER, loginId: null })

    await expect(requireGameUser('/ai?tab=weekly')).rejects.toThrow('ja /connect?next=%2Fja%2Fai%3Ftab%3Dweekly')
})
