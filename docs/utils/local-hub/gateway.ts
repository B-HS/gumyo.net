const GATEWAY_PORT = 9999
export const GATEWAY_URL = `http://localhost:${GATEWAY_PORT}`
const STORAGE_PATH = '/__r2'
export const STORAGE_URL = `${GATEWAY_URL}${STORAGE_PATH}`
const SIGN_IN_PATH = '/__sign-in'
const HOP_HEADERS = ['connection', 'keep-alive', 'transfer-encoding', 'upgrade']
const IDLE_TIMEOUT_SECONDS = 120
const REWRITTEN_TYPES = /application\/json/

const PROVIDER_PAGES = [
    { address: 'https://github.com/login/oauth/authorize', provider: 'github' },
    { address: 'https://accounts.google.com/o/oauth2/v2/auth', provider: 'google' },
]

const ACCOUNTS: Record<string, { code: string; label: string }[]> = {
    github: [
        { code: 'admin', label: '관리자 (블로그 소유자)' },
        { code: 'link', label: '일반 사용자' },
    ],
    google: [{ code: 'google', label: '관리자 (블로그 소유자)' }],
}

type GatewayOptions = { hubUrl: string; upstreamUrl: string; appOrigins: string[] }

const createSignInPage = (url: URL) => {
    const provider = url.searchParams.get('provider') ?? ''
    const callback = url.searchParams.get('redirect_uri') ?? ''
    if (!callback.startsWith(`${GATEWAY_URL}/`)) return new Response('허용하지 않는 주소', { status: 400 })
    const links = (ACCOUNTS[provider] ?? []).map(({ code, label }) => {
        const target = new URL(callback)
        target.searchParams.set('code', code)
        target.searchParams.set('state', url.searchParams.get('state') ?? '')
        return `<li><a data-account="${code}" href="${Bun.escapeHTML(target.href)}">${label}</a></li>`
    })
    return new Response(
        `<!doctype html><html lang="ko"><meta charset="utf-8"><title>로컬 로그인</title><body><h1>${Bun.escapeHTML(provider)} 로그인 대역</h1><ul>${links.join('')}</ul></body></html>`,
        { headers: { 'content-type': 'text/html; charset=utf-8' } },
    )
}

export const startGateway = ({ hubUrl, upstreamUrl, appOrigins }: GatewayOptions) => {
    const allowOrigin = (headers: Headers, request: Request) => {
        const origin = request.headers.get('origin')
        if (!origin || !appOrigins.includes(origin)) return headers
        headers.set('access-control-allow-origin', origin)
        headers.set('access-control-allow-credentials', 'true')
        headers.append('vary', 'Origin')
        return headers
    }

    const answerPreflight = (request: Request) =>
        new Response(null, {
            status: 204,
            headers: allowOrigin(
                new Headers({
                    'access-control-allow-methods': 'GET,HEAD,PUT,POST,DELETE,PATCH',
                    'access-control-allow-headers': request.headers.get('access-control-request-headers') ?? '',
                }),
                request,
            ),
        })

    const localize = (text: string) =>
        PROVIDER_PAGES.reduce(
            (localized, { address, provider }) => localized.replaceAll(`${address}?`, `${GATEWAY_URL}${SIGN_IN_PATH}?provider=${provider}&`),
            text.replaceAll(`${upstreamUrl}/r2`, STORAGE_URL),
        )

    const forward = async (request: Request, target: string) => {
        const headers = new Headers(request.headers)
        for (const name of HOP_HEADERS) headers.delete(name)
        headers.set('accept-encoding', 'identity')
        if (!headers.has('x-forwarded-for')) headers.set('x-forwarded-for', '127.0.0.1')
        const response = await fetch(target, {
            method: request.method,
            headers,
            body: request.body,
            redirect: 'manual',
            decompress: false,
            signal: request.signal,
        })
        const answered = allowOrigin(new Headers(response.headers), request)
        for (const name of HOP_HEADERS) answered.delete(name)
        const location = answered.get('location')
        if (location) answered.set('location', localize(location))
        if (!REWRITTEN_TYPES.test(answered.get('content-type') ?? ''))
            return new Response(response.body, { status: response.status, headers: answered })
        answered.delete('content-length')
        return new Response(localize(await response.text()), { status: response.status, headers: answered })
    }

    return Bun.serve({
        hostname: 'localhost',
        port: GATEWAY_PORT,
        idleTimeout: IDLE_TIMEOUT_SECONDS,
        maxRequestBodySize: Number.MAX_SAFE_INTEGER,
        fetch: (request) => {
            const url = new URL(request.url)
            if (request.method === 'OPTIONS' && request.headers.has('access-control-request-method')) return answerPreflight(request)
            if (url.pathname === SIGN_IN_PATH) return createSignInPage(url)
            if (url.pathname.startsWith(`${STORAGE_PATH}/`))
                return forward(request, `${upstreamUrl}/r2${url.pathname.slice(STORAGE_PATH.length)}${url.search}`)
            return forward(request, `${hubUrl}${url.pathname}${url.search}`)
        },
        error: (error) => new Response(`중계 오류: ${error.message}`, { status: 502 }),
    })
}
