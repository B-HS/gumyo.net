import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import type { NextResponse } from 'next/server'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

Object.assign(process.env, {
    HUB_API_URL: 'http://hub.internal.test:9000/',
    NEXT_PUBLIC_HUB_API_URL: 'https://hub.example.test',
    NEXT_PUBLIC_HUB_UPLOAD_URL: 'https://upload.example.test/files',
    BLOG_SITE_URL: 'https://blog-test.example.test:8443/',
    CALENDAR_SITE_URL: 'https://trip.gumyo.net',
    LUCK_SITE_URL: 'https://luck-test.example.test',
    TRIP_SITE_URL: 'https://trip-test.example.test',
})

const { getRedirectUrl, getRewrittenUrl, isRewrite, unstable_doesMiddlewareMatch } = await import('next/experimental/testing/server')
const { NextRequest } = await import('next/server')
const { config, proxy } = await import('@proxy')
const { SITE_PROXY_CONFIG } = await import('@shared/proxy/site-proxy-config')

const SERVER_ORIGIN = 'http://localhost:3000'
const NOT_FOUND_PATH = '/sites'
const NOT_FOUND_PATHS_WITH_NONCE = new Map([
    ['gumyo.net', '/sites/gumyo/not-found'],
    ['memo.gumyo.net', '/sites/memo/not-found'],
    ['trend.gumyo.net', '/sites/trender/not-found'],
])

const HOME_PATHS = {
    'bms.hyuns.uk': '/sites/rbms/ko',
    'badge.hyns.dev': '/sites/badge',
    'blog.gumyo.net': '/sites/blog',
    'calendar.gumyo.net': '/sites/calendar',
    'gumyo.net': '/sites/gumyo',
    'iidx.hyns.dev': '/sites/iidx-rank/ko',
    'keyboard.gumyo.net': '/sites/keyboard-studio',
    'luck.gumyo.net': '/sites/luck',
    'memo.gumyo.net': '/sites/memo',
    'resume.gumyo.net': '/sites/resume',
    'photo.hyns.dev': '/sites/scan-cropper/en',
    'storage.gumyo.net': '/sites/storage',
    'trend.gumyo.net': '/sites/trender',
    'trip.gumyo.net': '/sites/trip/ko',
}

const LOCAL_HOME_PATHS = {
    'rbms.localhost:3000': '/sites/rbms/ko',
    'badge.localhost:3000': '/sites/badge',
    'blog.localhost:3000': '/sites/blog',
    'calendar.localhost:3000': '/sites/calendar',
    'gumyo.localhost:3000': '/sites/gumyo',
    'iidx-rank.localhost:3000': '/sites/iidx-rank/ko',
    'keyboard-studio.localhost:3000': '/sites/keyboard-studio',
    'luck.localhost:3000': '/sites/luck',
    'memo.localhost:3000': '/sites/memo',
    'resume.localhost:3000': '/sites/resume',
    'scan-cropper.localhost:3000': '/sites/scan-cropper/en',
    'storage.localhost:3000': '/sites/storage',
    'trender.localhost:3000': '/sites/trender',
    'trip.localhost:3000': '/sites/trip/ko',
}

const PRODUCTION_HOSTS = [...Object.keys(HOME_PATHS), 'mail.gumyo.net', 'pf.hyns.dev', 'rirekisyo.gumyo.net'].toSorted()

const COMMON_HEADERS = {
    'x-frame-options': 'DENY',
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'strict-origin-when-cross-origin',
    'x-dns-prefetch-control': 'on',
    'permissions-policy': 'camera=(), microphone=(), geolocation=()',
}

const send = (host: string | null, path: string, headers: Record<string, string> = {}) =>
    proxy(new NextRequest(`${SERVER_ORIGIN}${path}`, { headers: { ...headers, ...(host === null ? {} : { host }) } }))

const getRewrittenPath = (response: NextResponse) => getRewrittenUrl(response)?.replace(SERVER_ORIGIN, '')
const getRedirectPath = (response: NextResponse) => getRedirectUrl(response)?.replace(SERVER_ORIGIN, '')
const getForwardedHeader = (response: Response, name: string) => response.headers.get(`x-middleware-request-${name}`)

const expectCommonHeaders = (response: Response) => expect(Object.fromEntries(response.headers)).toMatchObject(COMMON_HEADERS)

describe('Host 로 사이트를 고른다', () => {
    test.each(Object.entries({ ...HOME_PATHS, ...LOCAL_HOME_PATHS }))('%s 의 첫 화면은 %s 다', (host, path) => {
        const response = send(host, '/')

        expect(getRewrittenPath(response)).toBe(path)
        expect(getForwardedHeader(response, 'x-site')).toBe(path.split('/')[2] ?? '')
        expectCommonHeaders(response)
    })

    test('대문자와 포트가 있어도 같은 사이트다', () => {
        expect(getRewrittenPath(send('Badge.Hyns.Dev:443', '/a'))).toBe('/sites/badge/a')
    })

    test('쿼리와 인코딩한 글자를 유지한다', () => {
        expect(getRewrittenPath(send('blog.gumyo.net', '/article?keyword=%EA%B0%80&page=2'))).toBe('/sites/blog/article?keyword=%EA%B0%80&page=2')
        expect(getRewrittenPath(send('trip.gumyo.net', '/u/%EA%B0%80'))).toBe('/sites/trip/ko/u/%EA%B0%80')
        expect(getRewrittenPath(send('blog.gumyo.net', '/100%25'))).toBe('/sites/blog/100%25')
    })

    test.each([
        ['blog.gumyo.net', '/%E9'],
        ['blog.gumyo.net', '/api/auth/%E9'],
        ['resume.gumyo.net', '/ko/%E9'],
        ['trip.gumyo.net', '/100%'],
        ['trip.gumyo.net', '/u/%ED%95'],
    ])('인코딩이 깨진 주소는 404 다: %s%s', (host, path) => {
        const response = send(host, path)

        expect(getRewrittenPath(response)).toBe(NOT_FOUND_PATH)
        expect(response.headers.has('strict-transport-security')).toBe(true)
        expectCommonHeaders(response)
    })

    test('환경변수로 넣은 시험 호스트는 덮어쓸 수 있는 사이트에서만 받는다', () => {
        expect(getRewrittenPath(send('blog-test.example.test', '/'))).toBe('/sites/blog')
        expect(getRewrittenPath(send('blog.gumyo.net', '/'))).toBe('/sites/blog')
        expect(getRewrittenPath(send('luck-test.example.test', '/'))).toBe(NOT_FOUND_PATH)
        expect(getRewrittenPath(send('trip-test.example.test', '/'))).toBe(NOT_FOUND_PATH)
    })

    test('시험 호스트가 다른 사이트의 운영 주소와 겹치면 운영 주소를 따른다', () => {
        expect(getRewrittenPath(send('trip.gumyo.net', '/about'))).toBe('/sites/trip/ko/about')
    })

    test.each(['example.com', 'localhost:3000', 'blog.gumyo.net.example.com', 'www.gumyo.net', 'sites', ''])(
        '등록되지 않은 Host %p 는 404 다',
        (host) => {
            const response = send(host, '/')

            expect(getRewrittenPath(response)).toBe(NOT_FOUND_PATH)
            expect(response.headers.has('strict-transport-security')).toBe(false)
            expectCommonHeaders(response)
        },
    )
})

describe('내부 경로', () => {
    test.each(['/sites', '/sites/', '/sites/blog', '/sites/trip/ko/trips', '/sites/iidx-rank/icon.svg'])('%s 를 직접 부르면 404 다', (path) => {
        expect(getRewrittenPath(send('blog.gumyo.net', path))).toBe(NOT_FOUND_PATH)
        expect(getRewrittenPath(send('trip.gumyo.net', path, { 'accept-language': 'ja' }))).toBe(NOT_FOUND_PATH)
    })

    test('sites 로 시작하는 다른 주소는 막지 않는다', () => {
        expect(getRewrittenPath(send('blog.gumyo.net', '/sitesmap'))).toBe('/sites/blog/sitesmap')
    })

    test('Host 가 없는 요청은 파일만 그대로 넘긴다', () => {
        expect(isRewrite(send(null, '/sites/iidx-rank/iidx-logo/1.webp'))).toBe(false)
        expect(getRewrittenPath(send(null, '/sites/gumyo/admin'))).toBe(NOT_FOUND_PATH)
        expect(getRewrittenPath(send(null, '/'))).toBe(NOT_FOUND_PATH)
    })
})

describe('파일과 API', () => {
    test.each([
        ['blog.gumyo.net', '/favicon.ico', '/sites/blog/favicon.ico'],
        ['iidx.hyns.dev', '/icon.svg', '/sites/iidx-rank/icon.svg'],
        ['trip.gumyo.net', '/robots.txt', '/sites/trip/robots.txt'],
        ['trip.gumyo.net', '/og/trip/a?v=1', '/sites/trip/og/trip/a?v=1'],
        ['photo.hyns.dev', '/manifest.webmanifest', '/sites/scan-cropper/manifest.webmanifest'],
        ['storage.gumyo.net', '/sitemap.xml', '/sites/storage/sitemap.xml'],
        ['iidx.hyns.dev', '/u/a.b', '/sites/iidx-rank/u/a.b'],
    ])('%s%s 에는 언어 처리 없이 사이트만 붙인다', (host, path, expected) => {
        const response = send(host, path, { 'accept-language': 'ja' })

        expect(getRewrittenPath(response)).toBe(expected)
        expect(response.headers.has('set-cookie')).toBe(false)
        expect(getForwardedHeader(response, 'x-locale')).toBeNull()
    })

    test('상태 확인은 Host 와 관계없이 다시 쓰지 않는다', () => {
        ;['blog.gumyo.net', 'badge.hyns.dev', 'example.com', null].forEach((host) => {
            const response = send(host, '/api/health')
            expect(response.headers.get('x-middleware-next')).toBe('1')
            expectCommonHeaders(response)
        })
    })

    test('정적 산출물만 proxy 를 거치지 않는다', () => {
        const isMatched = (url: string) => unstable_doesMiddlewareMatch({ config, url })

        expect(['/', '/api/x', '/favicon.ico', '/sites/blog', '/sw.js', '/_next/other'].map(isMatched)).not.toContain(false)
        expect(['/_next/static/chunks/a.js', '/_next/image?url=a'].map(isMatched)).not.toContain(true)
    })
})

describe('로그인 API', () => {
    test.each([
        'blog.gumyo.net',
        'calendar.gumyo.net',
        'gumyo.net',
        'mail.gumyo.net',
        'memo.gumyo.net',
        'resume.gumyo.net',
        'rirekisyo.gumyo.net',
        'storage.gumyo.net',
        'trend.gumyo.net',
    ])('%s 는 hub 로 넘긴다', (host) => {
        const response = send(host, '/api/auth/get-session?disableCookieCache=true')

        expect(getRewrittenUrl(response)).toBe('http://hub.internal.test:9000/api/auth/get-session?disableCookieCache=true')
        expectCommonHeaders(response)
    })

    test.each([['badge.hyns.dev', '/sites/badge/api/auth/get-session']])('%s 는 자기 라우트로 간다', (host, expected) => {
        expect(getRewrittenPath(send(host, '/api/auth/get-session'))).toBe(expected)
    })

    const HUB_LOGIN_HOSTS = [
        'blog.gumyo.net',
        'calendar.gumyo.net',
        'gumyo.net',
        'mail.gumyo.net',
        'memo.gumyo.net',
        'resume.gumyo.net',
        'rirekisyo.gumyo.net',
        'storage.gumyo.net',
        'trend.gumyo.net',
    ]

    test.each(['/api/auth/admin/set-role', '/api/auth/admin', '/api/auth/%61dmin/set-role', '/api/auth/x/..%2Fadmin/set-role', '/api/auth/Admin/x'])(
        '%s 는 gumyo 만 hub 로 넘기고 나머지는 404 다',
        (path) => {
            const forwardedHosts = HUB_LOGIN_HOSTS.filter((host) => getRewrittenUrl(send(host, path))?.startsWith('http://hub.internal.test:9000/'))

            expect(forwardedHosts).toEqual(['gumyo.net'])
            expect(getRewrittenPath(send('blog.gumyo.net', path))).toBe(NOT_FOUND_PATH)
        },
    )

    test('쓰는 화면이 없는 세션 목록은 모든 사이트에서 404 다', () => {
        HUB_LOGIN_HOSTS.forEach((host) =>
            expect(getRewrittenPath(send(host, '/api/auth/list-sessions'))).toBe(NOT_FOUND_PATHS_WITH_NONCE.get(host) ?? NOT_FOUND_PATH),
        )
    })

    test.each(['link-social', 'list-accounts', 'update-user', 'callback/google'])('계정 화면이 쓰는 %s 는 그대로 넘긴다', (path) => {
        expect(getRewrittenUrl(send('mail.gumyo.net', `/api/auth/${path}`))).toBe(`http://hub.internal.test:9000/api/auth/${path}`)
    })

    test('이름이 비슷한 주소는 넘기지 않는다', () => {
        expect(getRewrittenPath(send('blog.gumyo.net', '/api/authors'))).toBe('/sites/blog/api/authors')
        expect(getRewrittenPath(send('blog.gumyo.net', '/x/api/auth/y'))).toBe('/sites/blog/x/api/auth/y')
    })
})

describe('API 를 모두 hub 가 답하는 사이트', () => {
    const HUB_ORIGIN = 'http://hub.internal.test:9000'

    const { hubApiPrefix } = SITE_PROXY_CONFIG.trip

    beforeEach(() => {
        SITE_PROXY_CONFIG.trip.hubApiPrefix = '/api/example'
    })

    afterEach(() => {
        SITE_PROXY_CONFIG.trip.hubApiPrefix = hubApiPrefix
    })

    test.each([
        ['/api/v1/trips?page=2&q=%EA%B0%80', '/api/example/v1/trips?page=2&q=%EA%B0%80'],
        ['/api/auth/callback?code=a', '/api/example/auth/callback?code=a'],
        ['/api/health', '/api/example/health'],
        ['/api/files/a.webp', '/api/example/files/a.webp'],
        ['/api/api/x', '/api/example/api/x'],
    ])('%s 는 %s 로 넘긴다', (path, expected) => {
        ;['trip.gumyo.net', 'trip.localhost:3000'].forEach((host) => {
            const response = send(host, path)

            expect(getRewrittenUrl(response)).toBe(`${HUB_ORIGIN}${expected}`)
            expectCommonHeaders(response)
        })
    })

    test.each([
        '/api/../api/admin/users',
        '/api/%2e%2e/api/admin/users',
        '/api/x/../../api/admin/users',
        '/api/..%2fadmin/users',
        '/api//admin/users',
    ])('%s 로도 접두사 밖의 주소를 부르지 못한다', (path) => {
        expect(getRewrittenUrl(send('trip.gumyo.net', path))).toStartWith(`${HUB_ORIGIN}/api/example/`)
    })

    test('화면과 인코딩이 깨진 주소는 앱이 답한다', () => {
        expect(getRewrittenPath(send('trip.gumyo.net', '/boards'))).toBe('/sites/trip/ko/boards')
        expect(getRewrittenPath(send('trip.gumyo.net', '/apis'))).toBe('/sites/trip/ko/apis')
        expect(getRewrittenPath(send('trip.gumyo.net', '/api/%E9'))).toBe(NOT_FOUND_PATH)
    })

    test('다른 사이트와 컨테이너의 상태 확인은 그대로다', () => {
        expect(getRewrittenPath(send('luck.gumyo.net', '/api/lotto'))).toBe('/sites/luck/api/lotto')
        ;['luck.gumyo.net', '127.0.0.1:3000', null].forEach((host) => {
            expect(send(host, '/api/health').headers.get('x-middleware-next')).toBe('1')
        })
    })
})

describe('iidx-rank 의 API', () => {
    const FILE_PATH = 'files/board/3f2b8c1e-5a47-4d9e-9b3a-1c2d3e4f5a6b.png'

    test.each([
        ['저장된 글의 그림', `/api/${FILE_PATH}`, `/api/iidx/${FILE_PATH}`],
        ['배포된 확장 프로그램의 세션', '/api/extension/session', '/api/iidx/extension/session'],
        ['기록 가져오기', '/api/import/records', '/api/iidx/import/records'],
        ['로그인', '/api/auth/get-session', '/api/iidx/auth/get-session'],
        ['사용자 목록', '/api/users?page=2', '/api/iidx/users?page=2'],
    ])('%s 은 언어를 거치지 않고 hub 로 간다', (_name, path, expected) => {
        ;['iidx.hyns.dev', 'iidx-rank.localhost:3000'].forEach((host) => {
            const response = send(host, path, { 'accept-language': 'ja' })

            expect(getRewrittenUrl(response)).toBe(`http://hub.internal.test:9000${expected}`)
            expect(response.headers.has('set-cookie')).toBe(false)
            expectCommonHeaders(response)
        })
    })
})

describe('trip 의 API 와 옛 주소', () => {
    test.each([
        ...[
            '/api/trips',
            '/api/trips/1/user-state?a=1',
            '/api/uploads',
            '/api/admin/reports?page=2',
            '/api/auth/start?provider=github&next=%2Ftrips',
        ],
        ...['/api/v1/trips?page=2', '/api/v1/trips/1', '/api/v1/token', '/api/v1/openapi.json', '/api/health'],
    ])('%s 는 언어를 거치지 않고 hub 로 넘긴다', (path) => {
        const response = send('trip.gumyo.net', path, { 'accept-language': 'ja' })

        expect(getRewrittenUrl(response)).toBe(`http://hub.internal.test:9000${path.replace('/api/', '/api/trip/')}`)
        expect(response.headers.has('set-cookie')).toBe(false)
        expectCommonHeaders(response)
    })

    test('끝에 / 가 붙은 API 주소는 뗀 주소로 보낸다', () => {
        const response = send('trip.gumyo.net', '/api/v1/trips/?page=2')

        expect([response.status, getRedirectPath(response)]).toEqual([308, '/api/v1/trips?page=2'])
    })

    test.each([
        ['/signup', '/login'],
        ['/en/signup?next=%2Ftrips', '/en/login'],
        ['/ja/verify-email?error=TOKEN_EXPIRED', '/ja/login'],
        ['/api/auth/callback/github?code=a&state=b', '/login'],
        ['/api/auth/callback/naver', '/login'],
        ['/api/auth/verify-email?token=a&callbackURL=%2F', '/login'],
    ])('없어진 %s 는 %s 로 보내고 쿼리는 넘기지 않는다', (path, expected) => {
        const response = send('trip.gumyo.net', path)

        expect([response.status, getRedirectPath(response)]).toEqual([307, expected])
    })

    test.each(['/signups', '/en/signup/x', '/boards/signup'])('%s 는 그대로 둔다', (path) => {
        expect(getRewrittenPath(send('trip.gumyo.net', path))).toStartWith('/sites/trip/')
    })
})

describe('rbms 의 API 와 난이도표', () => {
    const HUB_ORIGIN = 'http://hub.internal.test:9000'

    test.each([
        ['/api/health', '/api/rbms/health'],
        ['/api/auth/login', '/api/rbms/auth/login'],
        ['/api/fe/charts/search?q=a&page=2', '/api/rbms/fe/charts/search?q=a&page=2'],
        ['/tables/insane1/header.json', '/api/rbms/tables/insane1/header.json'],
        ['/tables/stella-st/data.json', '/api/rbms/tables/stella-st/data.json'],
    ])('%s 는 언어와 로그인을 거치지 않고 hub 의 %s 로 간다', (path, expected) => {
        ;['bms.hyuns.uk', 'rbms.localhost:3000'].forEach((host) => {
            const response = send(host, path, { 'accept-language': 'ja' })

            expect(getRewrittenUrl(response)).toBe(`${HUB_ORIGIN}${expected}`)
            expect(response.headers.has('set-cookie')).toBe(false)
            expectCommonHeaders(response)
        })
    })

    test.each([
        '/tables/insane1/other.json',
        '/tables/a/b/header.json',
        '/tables/..%2f..%2fadmin/header.json',
        '/tables/insane1/data.json%0a',
        '/ja/tables/insane1/header.json',
    ])('%s 는 hub 로 넘기지 않는다', (path) => {
        expect(getRewrittenUrl(send('bms.hyuns.uk', path))).toStartWith(`${SERVER_ORIGIN}/sites/rbms`)
    })

    test('끝 슬래시가 붙은 표의 주소는 언어 없이 이동한다', () => {
        const response = send('bms.hyuns.uk', '/tables/insane1/')

        expect([response.status, getRedirectPath(response)]).toEqual([308, '/tables/insane1'])
    })

    test('다른 사이트의 같은 주소는 hub 로 가지 않는다', () => {
        expect(getRewrittenPath(send('trip.gumyo.net', '/tables/insane1/header.json'))).toBe('/sites/trip/tables/insane1/header.json')
    })
})

describe('마크다운 주소', () => {
    test('blog 의 글 번호 뒤에 .md 가 있으면 원문 라우트로 잇는다', () => {
        expect(getRewrittenPath(send('blog.gumyo.net', '/article/12.md?v=1'))).toBe('/sites/blog/md/article/12?v=1')
    })

    test('숫자가 아닌 글과 다른 사이트에는 걸리지 않는다', () => {
        expect(getRewrittenPath(send('blog.gumyo.net', '/article/a.md'))).toBe('/sites/blog/article/a.md')
        expect(getRewrittenPath(send('trend.gumyo.net', '/article/12.md'))).toBe('/sites/trender/article/12.md')
    })
})

describe('주소에 있는 언어', () => {
    test.each([
        ['trip.gumyo.net', '/ja/boards', '/sites/trip/ja/boards', 'ja'],
        ['trip.gumyo.net', '/boards', '/sites/trip/ko/boards', 'ko'],
        ['iidx.hyns.dev', '/en', '/sites/iidx-rank/en', 'en'],
        ['bms.hyuns.uk', '/tables/insane1', '/sites/rbms/ko/tables/insane1', 'ko'],
        ['bms.hyuns.uk', '/ja/tables/insane1', '/sites/rbms/ja/tables/insane1', 'ja'],
        ['photo.hyns.dev', '/pwa', '/sites/scan-cropper/en/pwa', 'en'],
        ['photo.hyns.dev', '/ja/pwa', '/sites/scan-cropper/ja/pwa', 'ja'],
        ['trip.gumyo.net', '/u/a.b', '/sites/trip/ko/u/a.b', 'ko'],
        ['trip.gumyo.net', '/en/u/a.b', '/sites/trip/en/u/a.b', 'en'],
        ['mail.gumyo.net', '/ko', '/sites/mail/ko', 'ko'],
        ['mail.localhost:3000', '/en', '/sites/mail/en', 'en'],
        ['mail.gumyo.net', '/ko/mail?messageId=1', '/sites/mail/ko/mail?messageId=1', 'ko'],
        ['mail.gumyo.net', '/en/mail/settings', '/sites/mail/en/mail/settings', 'en'],
        ['pf.hyns.dev', '/ko', '/sites/portfolio/ko', 'ko'],
        ['pf.hyns.dev', '/ko/print', '/sites/portfolio/ko/print', 'ko'],
        ['portfolio.localhost:3000', '/ja/02-kataru', '/sites/portfolio/ja/02-kataru', 'ja'],
    ])('%s%s', (host, path, expected, locale) => {
        const response = send(host, path)

        expect(getRewrittenPath(response)).toBe(expected)
        expect(getForwardedHeader(response, 'x-locale')).toBe(locale)
    })

    test('처음 온 방문자를 브라우저 언어로 보내는 것은 trip, iidx-rank, rbms 다', () => {
        const japanese = { 'accept-language': 'ja,en;q=0.8' }

        expect(getRedirectPath(send('trip.gumyo.net', '/', japanese))).toBe('/ja')
        expect(getRedirectPath(send('iidx.hyns.dev', '/', japanese))).toBe('/ja')
        expect(getRedirectPath(send('bms.hyuns.uk', '/', japanese))).toBe('/ja')
        expect(getRewrittenPath(send('photo.hyns.dev', '/', japanese))).toBe('/sites/scan-cropper/en')
    })

    test('mail 은 언어가 없는 주소에 늘 접두사를 붙인다', () => {
        const readTarget = (path: string, headers?: Record<string, string>) => getRedirectPath(send('mail.gumyo.net', path, headers))

        expect(readTarget('/')).toBe('/ko')
        expect(readTarget('/', { 'accept-language': 'en' })).toBe('/en')
        expect(readTarget('/', { 'cookie': 'NEXT_LOCALE=ko', 'accept-language': 'en' })).toBe('/ko')
        expect(readTarget('/mail?q=a')).toBe('/ko/mail?q=a')
        expect(readTarget('/ja/mail')).toBe('/ko/ja/mail')
        expect(getRewrittenPath(send('mail.gumyo.net', '/sw.js'))).toBe('/sites/mail/sw.js')
    })

    test('portfolio 도 늘 접두사를 붙이고 없는 언어는 한국어로 보낸다', () => {
        const readTarget = (path: string, headers?: Record<string, string>) => getRedirectPath(send('pf.hyns.dev', path, headers))

        expect(readTarget('/')).toBe('/ko')
        expect(readTarget('/', { 'accept-language': 'ja' })).toBe('/ja')
        expect(readTarget('/', { 'accept-language': 'en' })).toBe('/ko')
        expect(readTarget('/02-kataru')).toBe('/ko/02-kataru')
        expect(getRewrittenPath(send('pf.hyns.dev', '/02-kataru/01-main.png'))).toBe('/sites/portfolio/02-kataru/01-main.png')
        expect(getRewrittenPath(send('pf.hyns.dev', '/og/site'))).toBe('/sites/portfolio/og/site')
    })

    test.each([
        ['/ko/01-bblog', '/ko/20-gumyo-net'],
        ['/ja/03-badge', '/ja/20-gumyo-net'],
        ['/ko/07-trender', '/ko/20-gumyo-net'],
        ['/08-calendar', '/20-gumyo-net'],
        ['/ja/05-scrollbar-toc', '/ja/21-sharpening'],
    ])('portfolio 의 합친 프로젝트 %s 는 %s 로 보낸다', (path, expected) => {
        expect(getRedirectPath(send('pf.hyns.dev', path))).toBe(expected)
    })

    test('고른 언어의 쿠키와 언어별 주소가 응답에 있다', () => {
        const { headers } = send('trip.gumyo.net', '/en/boards', { 'x-forwarded-proto': 'https' })

        expect(headers.getSetCookie()).toEqual([expect.stringContaining('NEXT_LOCALE=en')])
        expect(headers.get('link')).toContain('<https://trip.gumyo.net/ja/boards>; rel="alternate"; hreflang="ja"')
        expect(headers.get('link')).not.toContain('/sites/')
    })

    test('scan-cropper 는 언어 쿠키와 언어별 주소를 보내지 않는다', () => {
        const { headers } = send('photo.hyns.dev', '/ja')

        expect(headers.getSetCookie()).toEqual([])
        expect(headers.has('link')).toBe(false)
    })

    test('기본 언어의 접두사는 한 번에 떼고 쿼리를 남긴다', () => {
        const trip = send('trip.gumyo.net', '/ko/boards?q=1')
        const scanCropper = send('photo.hyns.dev', '/en/pwa?x=1')

        expect([trip.status, getRedirectPath(trip)]).toEqual([307, '/boards?q=1'])
        expect([scanCropper.status, getRedirectPath(scanCropper)]).toEqual([308, '/pwa?x=1'])
    })
})

describe('storage 의 언어 쿠키', () => {
    const readLocale = (headers: Record<string, string>) => {
        const response = send('storage.gumyo.net', '/', headers)
        return [getForwardedHeader(response, 'x-locale'), response.headers.getSetCookie().map((cookie) => cookie.split(';')[0])]
    }

    test('저장한 언어가 있으면 다시 쓰지 않는다', () => {
        expect(readLocale({ 'cookie': 'storage-locale=en', 'accept-language': 'ja' })).toEqual(['en', []])
    })

    test('예전 값 jp 는 ja 로 바꿔 저장한다', () => {
        expect(readLocale({ 'cookie': 'storage-locale=jp', 'accept-language': 'en' })).toEqual(['ja', ['storage-locale=ja']])
    })

    test('값이 없거나 모르는 값이면 브라우저 언어를 쓰고 없으면 한국어다', () => {
        expect(readLocale({ 'accept-language': 'en-US,en;q=0.9' })).toEqual(['en', ['storage-locale=en']])
        expect(readLocale({ 'cookie': 'storage-locale=toString', 'accept-language': 'fr' })).toEqual(['ko', ['storage-locale=ko']])
        expect(readLocale({})).toEqual(['ko', ['storage-locale=ko']])
    })

    test('쿠키는 1년 동안 전체 경로에서 쓴다', () => {
        const [cookie] = send('storage.gumyo.net', '/').headers.getSetCookie()

        expect(cookie).toContain('Path=/;')
        expect(cookie).toContain('Max-Age=31536000')
        expect(cookie).toContain('SameSite=lax')
        expect(cookie).not.toContain('Secure')
    })
})

describe('로그인이 필요한 화면', () => {
    test.each([
        ['calendar.gumyo.net', '/calendar?month=2', '/login?next=%2Fcalendar%3Fmonth%3D2'],
        ['calendar.gumyo.net', '/calendar/x', '/login?next=%2Fcalendar%2Fx'],
        ['memo.gumyo.net', '/app/p/1?in=all', '/login?next=%2Fapp%2Fp%2F1%3Fin%3Dall'],
        ['trip.gumyo.net', '/trips/3?tab=a', '/login?next=%2Ftrips%2F3%3Ftab%3Da'],
        ['trip.gumyo.net', '/settings', '/login?next=%2Fsettings'],
        ['trip.gumyo.net', '/en/settings/ai', '/en/login?next=%2Fen%2Fsettings%2Fai'],
        ['trip.gumyo.net', '/boards/free/new', '/login?next=%2Fboards%2Ffree%2Fnew'],
        ['trip.gumyo.net', '/boards/tips/new', '/login?next=%2Fboards%2Ftips%2Fnew'],
        ['trip.gumyo.net', '/boards/free/3/edit', '/login?next=%2Fboards%2Ffree%2F3%2Fedit'],
        ['bms.hyuns.uk', '/ai?tab=habit', '/login?next=%2Fai%3Ftab%3Dhabit'],
        ['bms.hyuns.uk', '/ja/folders/uf_1', '/ja/login?next=%2Fja%2Ffolders%2Fuf_1'],
        ['bms.hyuns.uk', '/admin/builds', '/login?next=%2Fadmin%2Fbuilds'],
        ['rirekisyo.gumyo.net', '/', '/login'],
        ['rirekisyo.gumyo.net', '/resume/new', '/login'],
        ['rirekisyo.gumyo.net', '/resume/3/edit?a=1', '/login'],
    ])('%s%s 를 비로그인으로 열면 로그인 화면으로 보낸다', (host, path, expected) => {
        const response = send(host, path)

        expect(getRedirectPath(response)).toBe(expected)
        if (!host.startsWith('memo.')) expectCommonHeaders(response)
        expect(response.headers.has('strict-transport-security')).toBe(true)
    })

    test('메모의 앱에서만 카메라와 마이크를 물을 수 있다', () => {
        const getPolicy = (path: string) => send('memo.gumyo.net', path).headers.get('permissions-policy')
        expect(getPolicy('/app')).toBe('camera=(self), microphone=(self), geolocation=()')
        expect(getPolicy('/login')).toBe(COMMON_HEADERS['permissions-policy'])
    })

    test('그 사이트의 세션 쿠키가 있으면 연다', () => {
        expect(getRewrittenPath(send('trip.gumyo.net', '/trips', { cookie: '__Secure-better-auth.session_token=a' }))).toBe('/sites/trip/ko/trips')
        expect(getRewrittenPath(send('calendar.gumyo.net', '/calendar', { cookie: 'better-auth.session_token=a' }))).toBe('/sites/calendar/calendar')
        expect(getRedirectPath(send('trip.gumyo.net', '/trips', { cookie: 'trip.session_token=a' }))).toStartWith('/login')
        expect(getRewrittenPath(send('bms.hyuns.uk', '/settings', { cookie: '__Host-rbms.session=a' }))).toBe('/sites/rbms/ko/settings')
        ;['better-auth.session_token=a', '__Host-iidx.session=a', 'trip.session_token=a'].forEach((cookie) => {
            expect(getRedirectPath(send('bms.hyuns.uk', '/settings', { cookie }))).toBe('/login?next=%2Fsettings')
        })
    })

    test('rirekisyo 는 세션 쿠키가 있으면 열고 없는 주소는 로그인 없이 404 로 넘긴다', () => {
        const cookie = { cookie: '__Secure-better-auth.session_token=a' }

        expect(getRewrittenPath(send('rirekisyo.gumyo.net', '/', cookie))).toBe('/sites/rirekisyo')
        expect(getRewrittenPath(send('rirekisyo.localhost:3000', '/resume/3', cookie))).toBe('/sites/rirekisyo/resume/3')
        expect(getRewrittenPath(send('rirekisyo.gumyo.net', '/login'))).toBe('/sites/rirekisyo/login')
        expect(getRewrittenPath(send('rirekisyo.gumyo.net', '/resumes'))).toBe('/sites/rirekisyo/resumes')
    })

    test('쿠키가 있어도 로그인 화면을 연다', () => {
        expect(getRewrittenPath(send('trip.gumyo.net', '/login', { cookie: 'better-auth.session_token=expired' }))).toBe('/sites/trip/ko/login')
        expect(getRewrittenPath(send('calendar.gumyo.net', '/login', { cookie: 'better-auth.session_token=expired' }))).toBe('/sites/calendar/login')
    })

    test('나머지 화면은 막지 않는다', () => {
        expect(getRewrittenPath(send('trip.gumyo.net', '/boards/free/1'))).toBe('/sites/trip/ko/boards/free/1')
        expect(getRewrittenPath(send('calendar.gumyo.net', '/calendars'))).toBe('/sites/calendar/calendars')
    })
})

describe('끝 슬래시', () => {
    test('떼고 영구 이동시킨다', () => {
        const response = send('badge.hyns.dev', '/about/?a=1')

        expect([response.status, getRedirectPath(response)]).toEqual([308, '/about?a=1'])
        expectCommonHeaders(response)
    })

    test('다른 도메인으로 보내지 않는다', () => {
        expect(getRedirectPath(send('badge.hyns.dev', '//example.com//'))).toBe('/example.com')
    })
})

describe('머리글', () => {
    test('브라우저가 보낸 내부 머리글을 믿지 않는다', () => {
        const page = send('blog.gumyo.net', '/', { 'x-site': 'gumyo', 'x-locale': 'ja' })
        const api = send('badge.hyns.dev', '/api/image', { 'x-site': 'gumyo', 'x-locale': 'ja' })

        expect([getForwardedHeader(page, 'x-site'), getForwardedHeader(page, 'x-locale')]).toEqual(['blog', null])
        expect([getForwardedHeader(api, 'x-site'), getForwardedHeader(api, 'x-locale')]).toEqual(['badge', null])
    })

    test('HSTS 는 운영 주소에만 있고 gumyo.net 은 하위 도메인을 넣지 않는다', () => {
        const readHsts = (host: string) => send(host, '/').headers.get('strict-transport-security')

        PRODUCTION_HOSTS.forEach((host) => {
            expect(readHsts(host)).toBe(host === 'gumyo.net' ? 'max-age=31536000' : 'max-age=31536000; includeSubDomains')
        })
        expect(readHsts('trip.localhost:3000')).toBeNull()
        expect(readHsts('blog-test.example.test')).toBeNull()
    })

    test('CSP 는 정해 둔 사이트에만 있다', () => {
        const hosts = PRODUCTION_HOSTS.filter((host) => send(host, '/').headers.has('content-security-policy'))

        expect(hosts).toEqual([
            'bms.hyuns.uk',
            'gumyo.net',
            'luck.gumyo.net',
            'mail.gumyo.net',
            'memo.gumyo.net',
            'photo.hyns.dev',
            'storage.gumyo.net',
            'trend.gumyo.net',
        ])
    })

    test('nonce 는 요청마다 새로 만들고 방문자가 보낸 값은 쓰지 않는다', () => {
        const forged = { 'x-nonce': 'forged', 'content-security-policy': "script-src 'nonce-forged'", 'x-request-path': '/forged' }
        const responses = [send('trend.gumyo.net', '/article?q=a', forged), send('trend.gumyo.net', '/article?q=a', forged)]
        const nonces = responses.map((response) => getForwardedHeader(response, 'x-nonce'))
        const other = send('blog.gumyo.net', '/', forged)

        expect(new Set([...nonces, 'forged']).size).toBe(3)
        responses.forEach((response, index) => {
            const policy = response.headers.get('content-security-policy')
            expect(policy).toContain(`'nonce-${nonces[index]}'`)
            expect(getForwardedHeader(response, 'content-security-policy')).toBe(policy)
            expect(getForwardedHeader(response, 'x-request-path')).toBe('/article?q=a')
        })
        expect(['x-nonce', 'content-security-policy', 'x-request-path'].map((name) => getForwardedHeader(other, name))).toEqual([null, null, '/'])
    })

    test.each(['/%E9', '/sites', '/sites/blog', '/api/auth/list-sessions'])(
        'nonce 를 쓰는 사이트는 막은 주소 %s 의 404 에도 nonce 를 싣는다',
        (path) => {
            NOT_FOUND_PATHS_WITH_NONCE.forEach((notFoundPath, host) => {
                const response = send(host, path, { 'x-nonce': 'forged' })
                const policy = response.headers.get('content-security-policy')

                expect(getRewrittenPath(response)).toBe(notFoundPath)
                expect(policy).toContain(`'nonce-${getForwardedHeader(response, 'x-nonce')}'`)
                expect(getForwardedHeader(response, 'content-security-policy')).toBe(policy)
            })
        },
    )

    test('gumyo 는 점이 든 일정 번호의 화면에도 nonce 를 싣는다', () => {
        const response = send('gumyo.net', '/manage/calendar/events/a%40google.com')

        expect(response.headers.get('content-security-policy')).toContain(`'nonce-${getForwardedHeader(response, 'x-nonce')}'`)
        expect(getForwardedHeader(response, 'x-request-path')).toBe('/manage/calendar/events/a%40google.com')
    })

    test('저장과 색인을 막는 머리글은 gumyo 의 관리 주소에만 있다', () => {
        const readHeaders = (host: string, path: string) => {
            const { headers } = send(host, path)
            return [headers.get('cache-control'), headers.get('x-robots-tag')]
        }

        ;['/admin', '/admin/login', '/admin/users?page=2', '/manage', '/manage/api-tokens'].forEach((path) => {
            expect(readHeaders('gumyo.net', path)).toEqual(['private, no-store', 'noindex, nofollow'])
        })
        ;['/', '/policy', '/administrator', '/x/admin'].forEach((path) => expect(readHeaders('gumyo.net', path)).toEqual([null, null]))
        expect(readHeaders('blog.gumyo.net', '/admin')).toEqual([null, null])
    })

    test('storage 의 CSP 는 hub 와 업로드 서버의 출처를 허용한다', () => {
        const policy = send('storage.gumyo.net', '/').headers.get('content-security-policy')

        expect(policy).toContain(
            "connect-src 'self' https://hub.example.test https://upload.example.test https://files.gumyo.net https://blogimg.gumyo.net",
        )
        expect(policy).toContain("frame-ancestors 'none'")
    })

    test('memo 는 끼워 넣는 주소만 다른 사이트에서 보이게 한다', () => {
        const readFrames = (host: string, path: string) => {
            const { headers } = send(host, path)
            return [headers.get('x-frame-options'), headers.get('content-security-policy')?.match(/frame-ancestors [^;]+/)?.[0]]
        }

        expect(readFrames('memo.gumyo.net', '/embed/team')).toEqual([null, 'frame-ancestors *'])
        ;['/', '/p/team', '/app', '/login', '/embedded', '/app/embed/team'].forEach((path) =>
            expect(readFrames('memo.gumyo.net', path)).toEqual(['DENY', "frame-ancestors 'none'"]),
        )
        expect(readFrames('storage.gumyo.net', '/embed/team')).toEqual(['DENY', "frame-ancestors 'none'"])
    })

    test('scan-cropper 는 운영에서만 https 로 올리고 이동 응답에도 CSP 가 있다', () => {
        const readPolicy = (host: string, path: string) => send(host, path).headers.get('content-security-policy')

        expect(readPolicy('photo.hyns.dev', '/')).toEndWith('; upgrade-insecure-requests')
        expect(readPolicy('photo.hyns.dev', '/en')).toContain("worker-src 'self' blob:")
        expect(readPolicy('scan-cropper.localhost', '/')).not.toContain('upgrade-insecure-requests')
    })

    test('서비스 워커의 캐시 머리글은 scan-cropper 에만 있다', () => {
        const worker = send('photo.hyns.dev', '/sw.js').headers

        expect(worker.get('cache-control')).toBe('public, max-age=0, must-revalidate')
        expect(worker.get('service-worker-allowed')).toBe('/')
        expect(send('photo.hyns.dev', '/sw-assets.json').headers.get('cache-control')).toBe('no-store')
        expect(send('blog.gumyo.net', '/sw.js').headers.has('service-worker-allowed')).toBe(false)
    })
})
