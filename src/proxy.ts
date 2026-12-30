import { type NextRequest, NextResponse } from 'next/server'
import { createServerHubUrl } from '@shared/api/hub-url'
import { getSiteRoot, NONCE_REQUEST_HEADER, REQUEST_PATH_HEADER, SITE_REQUEST_HEADER, type SiteId, SITES_ROOT } from '@shared/constants/site'
import { LOCALE_REQUEST_HEADER } from '@shared/i18n/locale'
import { COMMON_SECURITY_HEADERS, CONTENT_SECURITY_POLICY_HEADER, createStrictTransportSecurity } from '@shared/proxy/security-headers'
import { SITE_PROXY_CONFIG } from '@shared/proxy/site-proxy-config'
import { redirectToLogin } from '@shared/proxy/session-step'
import { findSiteByHost, isProductionHost } from '@shared/server/site-origin'

const HEALTH_PATH = '/api/health'
const ROUTE_HANDLER_PATH = /^\/(?:api|og)(?:\/|$)/
const API_ROOT = /^\/api(?=\/)/
const HUB_AUTH_PATH = /^\/api\/auth(?:\/|$)/
const OUTER_SLASHES = /^\/+|\/+$/g
const PERMANENT_REDIRECT = 308
const HUB_USER_ADMIN_PATH = /\/admin(?:\/|$)/i
const UNUSED_HUB_AUTH_PATH = /\/list-sessions(?:\/|$)/i
const SITE_NOT_FOUND_PATH = '/not-found'

const createUrl = (request: NextRequest, pathname: string) => {
    const url = new URL(request.url)
    url.pathname = pathname
    return url
}

const isHubApiPath = (site: SiteId, pathname: string) => SITE_PROXY_CONFIG[site].hubApiPrefix !== undefined && API_ROOT.test(pathname)

const isDecodable = (pathname: string) => {
    try {
        decodeURIComponent(pathname)
        return true
    } catch {
        return false
    }
}

const isHubAuthPathOpen = (site: SiteId, pathname: string) => {
    const path = decodeURIComponent(pathname)
    const { hasHubUserAdmin = false } = SITE_PROXY_CONFIG[site]
    return !UNUSED_HUB_AUTH_PATH.test(path) && (hasHubUserAdmin || !HUB_USER_ADMIN_PATH.test(path))
}

const rewriteToNotFound = (request: NextRequest) => NextResponse.rewrite(createUrl(request, SITES_ROOT))

const withHeaders = (response: NextResponse, headers: Record<string, string | null>) => {
    Object.entries(headers).forEach(([name, value]) => (value === null ? response.headers.delete(name) : response.headers.set(name, value)))
    return response
}

const createNonce = () => btoa(crypto.randomUUID())

const getSiteHeaders = (request: NextRequest, site: SiteId, host: string, nonce: string) => {
    const { getResponseHeaders, hasSubdomainsOutsideApp = false } = SITE_PROXY_CONFIG[site]
    const isProduction = isProductionHost(site, host)

    return {
        ...COMMON_SECURITY_HEADERS,
        ...(isProduction
            ? { 'Strict-Transport-Security': createStrictTransportSecurity({ shouldIncludeSubDomains: !hasSubdomainsOutsideApp }) }
            : {}),
        ...getResponseHeaders?.({ pathname: request.nextUrl.pathname, isProductionHost: isProduction, nonce }),
    }
}

const routeToSite = (request: NextRequest, site: SiteId, nonce: string, siteHeaders: Record<string, string | null>) => {
    const { pathname, search } = request.nextUrl
    const {
        dottedPagePattern,
        hasNonce = false,
        hubApiPrefix,
        hubFilePattern,
        isHubAuthForwarded = false,
        movedPaths = [],
        resolveLocale,
        rewrites = [],
        session,
    } = SITE_PROXY_CONFIG[site]

    const requestHeaders = new Headers(request.headers)
    requestHeaders.set(SITE_REQUEST_HEADER, site)
    requestHeaders.set(REQUEST_PATH_HEADER, `${pathname}${search}`)
    ;[LOCALE_REQUEST_HEADER, NONCE_REQUEST_HEADER, CONTENT_SECURITY_POLICY_HEADER].forEach((name) => requestHeaders.delete(name))
    if (hasNonce) {
        requestHeaders.set(NONCE_REQUEST_HEADER, nonce)
        requestHeaders.set(CONTENT_SECURITY_POLICY_HEADER, siteHeaders[CONTENT_SECURITY_POLICY_HEADER] ?? '')
    }

    const rewriteToSite = (path: string) =>
        NextResponse.rewrite(createUrl(request, `${getSiteRoot(site)}${path}`), { request: { headers: requestHeaders } })
    const refusePath = () => (hasNonce ? rewriteToSite(SITE_NOT_FOUND_PATH) : rewriteToNotFound(request))

    if (pathname === SITES_ROOT || pathname.startsWith(`${SITES_ROOT}/`) || !isDecodable(pathname)) return refusePath()
    if (pathname !== '/' && pathname.endsWith('/')) {
        return NextResponse.redirect(createUrl(request, `/${pathname.replace(OUTER_SLASHES, '')}`), PERMANENT_REDIRECT)
    }
    const movedPath = movedPaths.find(({ pattern }) => pattern.test(pathname))
    if (movedPath !== undefined) return NextResponse.redirect(new URL(pathname.replace(movedPath.pattern, movedPath.destination), request.url))
    if (hubApiPrefix !== undefined && isHubApiPath(site, pathname)) {
        return NextResponse.rewrite(createServerHubUrl(`${pathname.replace(API_ROOT, hubApiPrefix)}${search}`))
    }
    if (hubApiPrefix !== undefined && hubFilePattern?.test(pathname)) {
        return NextResponse.rewrite(createServerHubUrl(`${hubApiPrefix}${pathname}${search}`))
    }
    if (isHubAuthForwarded && HUB_AUTH_PATH.test(pathname)) {
        return isHubAuthPathOpen(site, pathname) ? NextResponse.rewrite(createServerHubUrl(`${pathname}${search}`)) : refusePath()
    }

    const isFile = pathname.includes('.') && !dottedPagePattern?.test(pathname)
    const isPage = !isFile && !ROUTE_HANDLER_PATH.test(pathname)
    const localeStep = isPage ? resolveLocale?.(request) : undefined
    if (localeStep?.kind === 'redirect') return localeStep.response

    const page = localeStep ?? { pathname, localePrefix: '', localeSegment: '', responseHeaders: [] }
    const loginRedirect = isPage && session !== undefined ? redirectToLogin(request, session, page) : null
    if (loginRedirect !== null) return loginRedirect

    if (localeStep !== undefined) requestHeaders.set(LOCALE_REQUEST_HEADER, localeStep.locale)

    const rewrite = rewrites.find(({ pattern }) => pattern.test(page.pathname))
    const routePath = rewrite === undefined ? page.pathname : page.pathname.replace(rewrite.pattern, rewrite.destination)
    const response = rewriteToSite(`${page.localeSegment}${routePath === '/' ? '' : routePath}`)
    page.responseHeaders.forEach(([name, value]) => response.headers.append(name, value))
    return response
}

export const proxy = (request: NextRequest) => {
    const { pathname } = request.nextUrl
    const host = request.headers.get('host')
    const site = host === null ? null : findSiteByHost(host)
    const isHealthRequest = pathname === HEALTH_PATH && (site === null || !isHubApiPath(site, pathname))
    const isInternalFileRequest = host === null && pathname.includes('.')
    if (isHealthRequest || isInternalFileRequest) return withHeaders(NextResponse.next(), COMMON_SECURITY_HEADERS)

    if (host === null || site === null) return withHeaders(rewriteToNotFound(request), COMMON_SECURITY_HEADERS)

    const nonce = createNonce()
    const siteHeaders = getSiteHeaders(request, site, host, nonce)
    return withHeaders(routeToSite(request, site, nonce, siteHeaders), siteHeaders)
}

export const config = { matcher: ['/((?!_next/static|_next/image).*)'] }
