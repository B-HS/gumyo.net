import { afterEach, expect, spyOn, test } from 'bun:test'
import * as env from '@shared/iidx-rank/server/env'
import { getSiteRequestOrigins, isExtensionOrigin, isSiteRequestOrigin } from '@shared/iidx-rank/server/request-origin'
import { FIXED_ENV, setFixedEnv } from '@tests/support/iidx-rank/fixed-env'

const SITE_ORIGIN = 'https://iidx.hyns.dev'

setFixedEnv()
const fixedEnv = env.getEnv()
const readEnv = spyOn(env, 'getEnv')
const setAuthUrl = (url: string) => readEnv.mockReturnValue({ ...fixedEnv, BETTER_AUTH_URL: url })

afterEach(() => readEnv.mockReturnValue(fixedEnv))

test.each(['http://localhost:31055', 'http://127.0.0.1:31055', 'http://iidx-rank.localhost:31055'])('인증 주소가 %s 이면 그 출처를 받는다', (url) => {
    setAuthUrl(`${url}/api`)

    expect(getSiteRequestOrigins()).toEqual([SITE_ORIGIN, url])
})

test.each(['https://iidx-rank.vercel.app', 'https://localhost.example.test', 'https://evil-localhost'])(
    '인증 주소가 %s 이면 더하지 않는다',
    (url) => {
        setAuthUrl(url)

        expect(getSiteRequestOrigins()).toEqual([SITE_ORIGIN])
    },
)

test('사이트의 쓰기는 확장 프로그램과 없는 출처를 받지 않는다', () => {
    expect([SITE_ORIGIN, FIXED_ENV.IIDX_BETTER_AUTH_URL].map(isSiteRequestOrigin)).toEqual([true, true])
    expect([null, 'null', 'https://blog.gumyo.net', FIXED_ENV.IIDX_EXTENSION_ORIGINS].map(isSiteRequestOrigin)).toEqual([false, false, false, false])
})

test('확장 프로그램은 목록에 있는 것만 받는다', () => {
    expect([FIXED_ENV.IIDX_EXTENSION_ORIGINS, `chrome-extension://${'b'.repeat(32)}`, SITE_ORIGIN, null].map(isExtensionOrigin)).toEqual([
        true,
        false,
        false,
        false,
    ])
})
