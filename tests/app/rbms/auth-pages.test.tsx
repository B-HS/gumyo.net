import { afterAll, beforeEach, expect, mock, test } from 'bun:test'
import * as navigation from 'next/navigation'
import ko from '@shared/rbms/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

const HUB = { name: '홍길동', email: 'ho***@example.test', mark: '7d'.repeat(16) }
const ACCOUNT = { id: 'player', name: '홍길동', linked_at: null, has_password: true }

class Redirected extends Error {}

const readConnection = mock()
const Login = () => null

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
mock.module('@entities/rbms/account/account.server', () => ({ readConnection }))
mock.module('@widgets/rbms/auth/connect', () => ({ Connect: () => null }))
mock.module('@widgets/rbms/auth/login', () => ({ Login }))

const { default: ConnectPage } = await import('@app/sites/rbms/[locale]/(shell)/connect/page')
const { default: LoginPage } = await import('@app/sites/rbms/[locale]/(shell)/login/page')

type Query = Record<string, string>

const createProps = (query: Query) => ({ params: Promise.resolve({ locale: 'ja' }), searchParams: Promise.resolve(query) })
const openConnect = async (query: Query = {}) => ConnectPage(createProps(query))

beforeEach(() => readConnection.mockReset())
afterAll(() => mock.restore())

test.each([
    ['비로그인이면 로그인으로', null, {}, 'ja:/login'],
    ['비로그인인데 가려던 곳이 있으면 그 주소를 들고', null, { next: '/ja/folders?a=1' }, 'ja:/login?next=%2Fja%2Ffolders%3Fa%3D1'],
    ['비로그인인데 다른 사이트로 가라는 주소면 버리고', null, { next: '//evil.test' }, 'ja:/login'],
    ['게임 비밀번호로 들어왔으면 설정으로', { userId: 'a', hub: null, account: ACCOUNT }, { next: '/ja/folders' }, 'ja:/settings'],
    ['계정이 있으면 가려던 곳으로', { userId: 'a', hub: HUB, account: ACCOUNT }, { next: '/ja/folders' }, '/ja/folders'],
    ['자기 자신으로 가라는 주소면 첫 화면으로', { userId: 'a', hub: HUB, account: ACCOUNT }, { next: '/ja/connect' }, '/ja'],
])('/connect 는 %s 보낸다', async (_name, connection, query, path) => {
    readConnection.mockResolvedValue(connection)

    await expect(openConnect(query)).rejects.toThrow(new Redirected(path))
})

test('게임 계정이 없으면 가려던 곳을 들고 고르게 한다', async () => {
    readConnection.mockResolvedValue({ userId: 'a', hub: HUB, account: null })

    expect(await openConnect({ next: '/ja/folders' })).toMatchObject({ key: 'a', props: { hub: HUB, account: null, nextPath: '/ja/folders' } })
})

test('누가 로그인했는지 읽지 못하면 비로그인으로 보내지 않는다', async () => {
    readConnection.mockRejectedValue(new Error('SERVICE_UNAVAILABLE'))

    await expect(openConnect()).rejects.toThrow('SERVICE_UNAVAILABLE')
})

test.each([
    [{ next: '/ja/folders#a' }, '/ja/folders#a', null],
    [{ next: 'https://evil.test' }, '/ja', null],
    [{ next: '/en/signup', error: 'access_denied' }, '/ja', 'access_denied'],
])('/login 은 %o 의 돌아갈 주소를 확인해 넘긴다', async (query, nextPath, returnedErrorCode) => {
    const page = await LoginPage(createProps(query))

    expect(page).toMatchObject({ props: { children: { props: { children: { type: Login, props: { nextPath, returnedErrorCode } } } } } })
})
