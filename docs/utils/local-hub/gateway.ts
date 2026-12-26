import { HUB_ONLY_ACCOUNTS, HUB_SESSION_COOKIE, getSessionToken, signCookie, SIGNED_IN_ROLES } from './accounts'
import { answerAiProvider } from './ai-provider'
import { LOOPBACK_ADDRESSES } from './commands'
import { createMailbox, MAIL_PATH } from './mailbox'
import { answerRbmsAiProvider } from './rbms-ai-provider'
import type { Slot } from './slot'

const FILE_PATH = '/__files'
const PROVIDER_PATH = '/__sign-in'
const DIRECT_SIGN_IN_PATH = '/__sign-in-as/'
const UPSTREAM_PATH = /^\/([\w-]+(?:\.[\w-]+)+)(\/.*)$/
const OBJECT_STORAGE_HOST = '.r2.cloudflarestorage.com'
const HOP_HEADERS = ['connection', 'keep-alive', 'transfer-encoding', 'upgrade']
const IDLE_TIMEOUT_SECONDS = 250
const REWRITTEN_TYPES = /application\/json/
const VISITOR_ADDRESS = '127.0.0.1'

const PROVIDER_PAGES = [
    { address: 'https://github.com/login/oauth/authorize', provider: 'github' },
    { address: 'https://accounts.google.com/o/oauth2/v2/auth', provider: 'google' },
]

const PROVIDER_ACCOUNTS: Record<string, { code: string; label: string }[]> = {
    github: [
        { code: 'admin', label: '관리자' },
        ...HUB_ONLY_ACCOUNTS.map(({ role, name }) => ({ code: role, label: name })),
        { code: 'link', label: '일반 사용자' },
        { code: 'new', label: '처음 온 사람' },
        { code: 'banned', label: '정지된 사용자' },
    ],
    google: [
        { code: 'google', label: '관리자' },
        { code: 'googlenew', label: '처음 온 사람' },
    ],
}

type GatewayOptions = { slot: Slot; hubServerUrl: string | null; signedFileUrl?: string }

export const getFileUrl = (slot: Slot, bucket: string) => `${slot.origins.hub}${FILE_PATH}/${bucket}`

export const startGateway = ({ slot, hubServerUrl, signedFileUrl = `${slot.origins.hub}${FILE_PATH}` }: GatewayOptions) => {
    const { origins, servicesUrl, domain, ports } = slot
    const pageOrigins = [origins.old, origins.new, origins.hub]
    const answerMail = createMailbox()
    const answerAi = slot.site === 'rbms' ? answerRbmsAiProvider : answerAiProvider

    const allowOrigin = (headers: Headers, request: Request) => {
        const origin = request.headers.get('origin')
        if (origin === null || !pageOrigins.includes(origin)) return headers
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

    const createProviderPage = (url: URL) => {
        const callback = url.searchParams.get('redirect_uri') ?? ''
        if (!callback.startsWith(`${origins.hub}/`)) return new Response('허용하지 않는 주소', { status: 400 })
        const provider = url.searchParams.get('provider') ?? ''
        const links = (PROVIDER_ACCOUNTS[provider] ?? []).map(({ code, label }) => {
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

    const signInDirectly = (url: URL) => {
        const requested = url.pathname.slice(DIRECT_SIGN_IN_PATH.length)
        const role = SIGNED_IN_ROLES.find((candidate) => candidate === requested)
        const target = new URL(url.searchParams.get('to') ?? origins.new)
        if (role === undefined || !pageOrigins.includes(target.origin)) return new Response('허용하지 않는 요청', { status: 400 })
        const cookie = `${HUB_SESSION_COOKIE}=${signCookie(getSessionToken(role))}; Domain=${domain}; Path=/; HttpOnly; SameSite=Lax`
        return new Response(null, { status: 302, headers: { 'location': target.href, 'set-cookie': cookie } })
    }

    const localize = (text: string) =>
        PROVIDER_PAGES.reduce(
            (localized, { address, provider }) => localized.replaceAll(`${address}?`, `${origins.hub}${PROVIDER_PATH}?provider=${provider}&`),
            text.replaceAll(`${servicesUrl}/r2`, signedFileUrl),
        )

    const shareCookies = (headers: Headers) => {
        const cookies = headers.getSetCookie()
        headers.delete('set-cookie')
        cookies.forEach((cookie) => headers.append('set-cookie', `${cookie}; Domain=${domain}`))
    }

    const forward = async (request: Request, target: string) => {
        const headers = new Headers(request.headers)
        HOP_HEADERS.forEach((name) => headers.delete(name))
        headers.set('accept-encoding', 'identity')
        if (!headers.has('x-forwarded-for')) headers.set('x-forwarded-for', VISITOR_ADDRESS)
        const response = await fetch(target, {
            method: request.method,
            headers,
            body: request.body,
            redirect: 'manual',
            decompress: false,
            signal: request.signal,
        })
        const answered = allowOrigin(new Headers(response.headers), request)
        HOP_HEADERS.forEach((name) => answered.delete(name))
        shareCookies(answered)
        const location = answered.get('location')
        if (location !== null) answered.set('location', localize(location))
        if (!REWRITTEN_TYPES.test(answered.get('content-type') ?? '')) {
            return new Response(response.body, { status: response.status, headers: answered })
        }
        answered.delete('content-length')
        return new Response(localize(await response.text()), { status: response.status, headers: answered })
    }

    const reachUpstream = async (request: Request, host: string, path: string) => {
        const aiAnswer = await answerAi(request, host, path)
        if (aiAnswer !== null) return aiAnswer
        const target = host.endsWith(OBJECT_STORAGE_HOST) ? `/r2${path}` : `/${host}${path}`
        const body = request.body === null ? undefined : await request.arrayBuffer()
        return fetch(`${servicesUrl}${target}`, { method: request.method, headers: request.headers, body, redirect: 'manual' })
    }

    const answer = (request: Request) => {
        const url = new URL(request.url)
        const [, upstreamHost, upstreamPath] = UPSTREAM_PATH.exec(url.pathname) ?? []
        if (upstreamHost !== undefined && upstreamPath !== undefined) return reachUpstream(request, upstreamHost, `${upstreamPath}${url.search}`)
        if (request.method === 'OPTIONS' && request.headers.has('access-control-request-method')) return answerPreflight(request)
        if (url.pathname.startsWith(`${FILE_PATH}/`)) {
            return forward(request, `${servicesUrl}/r2${url.pathname.slice(FILE_PATH.length)}${url.search}`)
        }
        if (url.pathname === MAIL_PATH) return answerMail(request)
        if (hubServerUrl === null) return new Response('이 사이트는 hub 를 쓰지 않는다', { status: 404 })
        if (url.pathname === PROVIDER_PATH) return createProviderPage(url)
        if (url.pathname.startsWith(DIRECT_SIGN_IN_PATH)) return signInDirectly(url)
        return forward(request, `${hubServerUrl}${url.pathname}${url.search}`)
    }

    return LOOPBACK_ADDRESSES.map((hostname) =>
        Bun.serve({
            hostname,
            port: ports.hub,
            idleTimeout: IDLE_TIMEOUT_SECONDS,
            maxRequestBodySize: Number.MAX_SAFE_INTEGER,
            fetch: answer,
            error: (error) => new Response(`중계 오류: ${error.message}`, { status: 502 }),
        }),
    )
}
