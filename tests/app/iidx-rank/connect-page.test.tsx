import { afterAll, beforeEach, expect, mock, test } from 'bun:test'
import * as navigation from 'next/navigation'
import type { Connection } from '@entities/iidx-rank/account/account.dto'
import ko from '@shared/iidx-rank/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

const HUB = { name: '홍길동', email: 'pl***@example.test', mark: '0123456789abcdef0123456789abcdef' }
const ACCOUNT = { handle: 'player', email: null, hasPassword: false, linkedAt: null, isEmpty: false }

class Redirected extends Error {}

const readConnection = mock<() => Promise<Connection | null>>()

mockNextIntl(ko, 'ja')
mock.module('next/navigation', () => ({
    ...navigation,
    redirect: (path: string) => {
        throw new Redirected(path)
    },
}))
mock.module('@shared/i18n/navigation', () => ({
    getPathname: ({ href, locale }: { href: string; locale: string }) => (locale === 'ko' ? href : `/${locale}${href === '/' ? '' : href}`),
    redirect: ({ href, locale }: { href: string; locale: string }) => {
        throw new Redirected(`${locale}:${href}`)
    },
}))
mock.module('@entities/iidx-rank/account/account.server', () => ({ readConnection }))
mock.module('@widgets/iidx-rank/connect/connect', () => ({ Connect: () => null }))

const { default: ConnectPage } = await import('@app/sites/iidx-rank/[locale]/(shell)/connect/page')

const open = async (searchParams: Record<string, string> = {}) => ConnectPage({ searchParams: Promise.resolve(searchParams) })

beforeEach(() => readConnection.mockReset())
afterAll(() => mock.restore())

test.each([
    ['비로그인이면 첫 화면으로', null, {}, '/ja'],
    ['비로그인인데 가려던 곳이 있으면 그곳으로', null, { next: '/ja/import?a=1' }, '/ja/import?a=1'],
    ['비로그인인데 다른 사이트로 가라는 주소면 첫 화면으로', null, { next: '//evil.test' }, '/ja'],
    [
        '로그인하다 실패했으면 이유를 들고 가려던 곳으로',
        null,
        { next: '/ja/import?a=1', error: 'access_denied' },
        '/ja/import?a=1&error=access_denied',
    ],
    ['비밀번호로 들어왔으면 설정으로', { hub: null, account: ACCOUNT }, { next: '/import' }, 'ja:/settings'],
    [
        '잇다가 실패했으면 이유를 들고 설정으로',
        { hub: null, account: ACCOUNT },
        { error: 'account_not_linked' },
        'ja:/settings?error=account_not_linked',
    ],
    ['로그인하다 실패했으면 이유를 들고 첫 화면으로', null, { error: 'access_denied' }, '/ja?error=access_denied'],
    ['계정이 있으면 가려던 곳으로', { hub: HUB, account: ACCOUNT }, { next: '/ja/import?a=1' }, '/ja/import?a=1'],
    ['다른 사이트로 가라는 주소면 첫 화면으로', { hub: HUB, account: ACCOUNT }, { next: '//evil.test' }, '/ja'],
    ['자기 자신으로 가라는 주소면 첫 화면으로', { hub: HUB, account: ACCOUNT }, { next: '/ja/connect' }, '/ja'],
])('%s 보낸다', async (_name, connection, query, path) => {
    readConnection.mockResolvedValue(connection)

    await expect(open(query)).rejects.toThrow(new Redirected(path))
})

test.each([
    ['계정이 없으면 가려던 곳을 들고 고르게 한다', null, { next: '/ja/import' }, '/ja/import'],
    ['가려던 곳이 없으면 이어진 계정을 보인다', ACCOUNT, {}, null],
])('%s', async (_name, account, query, nextPath) => {
    readConnection.mockResolvedValue({ hub: HUB, account })

    expect(await open(query)).toMatchObject({ props: { hub: HUB, account, nextPath } })
})

test('누가 로그인했는지 읽지 못하면 비로그인으로 보내지 않는다', async () => {
    readConnection.mockRejectedValue(new Error('SERVICE_UNAVAILABLE'))

    await expect(open()).rejects.toThrow('SERVICE_UNAVAILABLE')
})
