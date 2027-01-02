import type { NextRequest } from 'next/server'
import { getHubUploadUrl, getHubUrl } from '@shared/api/hub-url'
import { ANALYTICS_CONNECT_SOURCES, ANALYTICS_IMAGE_SOURCES, ANALYTICS_SCRIPT_SOURCES } from '@shared/constants/analytics-origin'
import { APPLE_MAPS_SOURCES } from '@shared/constants/apple-maps-origin'
import { PUBLIC_FILE_HOSTS } from '@shared/constants/remote-image-hosts'
import { getSiteConfig, type SiteId, SITES } from '@shared/constants/site'
import { LOCALES } from '@shared/i18n/locale'
import { createLocaleRewriter, type LocaleStepResult } from '@shared/i18n/rewrite-locale'
import { createLocaleRouting, routing } from '@shared/i18n/routing'
import { getSiteLocales } from '@shared/lib/seo/localized-url'
import { createCookieLocaleReader } from '@shared/proxy/locale-step'
import { CAPTURING_PERMISSIONS_POLICY, createContentSecurityPolicy } from '@shared/proxy/security-headers'
import type { SessionStepConfig } from '@shared/proxy/session-step'
import { EMBED_ORIGINS } from '@shared/constants/embed-origins'
import { EXCHANGE_RATE_ORIGIN } from '@shared/constants/exchange-rate-origin'

type SiteResponseContext = { pathname: string; isProductionHost: boolean; nonce: string }

type SiteProxyConfig = {
    resolveLocale?: (request: NextRequest) => LocaleStepResult
    dottedPagePattern?: RegExp
    session?: SessionStepConfig
    isHubAuthForwarded?: boolean
    /** Sends every `/api/*` request of the site to this path of the hub, the login and `/api/health` included. Do not combine it with `isHubAuthForwarded`, which is for the hub login. */
    hubApiPrefix?: `/api/${string}`
    /** Paths outside `/api` that the hub answers as well. They go below `hubApiPrefix` as they are. */
    hubFilePattern?: RegExp
    /** Whether the CSP has a nonce. A page made at build time has none, so the site draws its own 404 for a refused path, and it needs a `page.tsx` for `/`. */
    hasNonce?: boolean
    hasSubdomainsOutsideApp?: boolean
    /** Whether the pages of the site manage users through the login API of the hub. */
    hasHubUserAdmin?: boolean
    rewrites?: readonly { pattern: RegExp; destination: string }[]
    /** Pages and API paths that are gone, with the page that took their place. Their query is dropped. */
    movedPaths?: readonly { pattern: RegExp; destination: string }[]
    /** `null` takes away a header that all sites have. */
    getResponseHeaders?: (context: SiteResponseContext) => Record<string, string | null>
}

const INLINE = "'unsafe-inline'"
const EVAL = "'unsafe-eval'"
/** Apple draws its maps with it. */
const WEB_ASSEMBLY = "'wasm-unsafe-eval'"
const DEVELOPMENT_SCRIPT_SOURCES = process.env.NODE_ENV === 'production' ? [] : [EVAL]
const PAGE_SCRIPT_SOURCES = [INLINE, ...DEVELOPMENT_SCRIPT_SOURCES]

const SIGNED_FILE_HOST = 'https://*.r2.cloudflarestorage.com'
const MAIL_MEDIA_SOURCES = ['data:', 'blob:', 'https:', 'http:']
const STORAGE_FILE_HOSTS = [...PUBLIC_FILE_HOSTS.map((host) => `https://${host}`), SIGNED_FILE_HOST]
const STORAGE_AVATAR_HOSTS = ['https://avatars.githubusercontent.com', 'https://lh3.googleusercontent.com']
const GUMYO_CONSOLE_PATH = /^\/(?:admin|manage)(?:\/|$)/
/** A model that the user runs on the same computer answers questions about the memos. */
const LOCAL_MODEL_HOSTS = ['http://localhost:*', 'http://127.0.0.1:*']
const MEMO_APP_PATH = /^\/app(?:\/|$)/
const MEMO_EMBED_PATH = /^\/embed\//

const getHubOrigin = () => new URL(getHubUrl()).origin

const getDriveDownloadSources = () => [getHubOrigin(), SIGNED_FILE_HOST]

const SERVICE_WORKER_FILE_HEADERS: Readonly<Record<string, Record<string, string>>> = {
    '/sw.js': { 'Cache-Control': 'public, max-age=0, must-revalidate', 'Service-Worker-Allowed': '/' },
    '/sw-assets.json': { 'Cache-Control': 'no-store' },
}

const createPrefixedLocaleRewriter = (site: SiteId) =>
    createLocaleRewriter({
        routing: createLocaleRouting({ defaultLocale: getSiteConfig(site).defaultLocale, locales: getSiteLocales(site), localePrefix: 'always' }),
    })

export const SITE_PROXY_CONFIG: Readonly<Record<SiteId, SiteProxyConfig>> = {
    'badge': {},
    'blog': {
        isHubAuthForwarded: true,
        rewrites: [{ pattern: /^\/article\/(\d+)\.md$/, destination: '/md/article/$1' }],
    },
    'calendar': {
        isHubAuthForwarded: true,
        session: { protectedPatterns: [/^\/calendar(?:\/|$)/], loginPath: '/login' },
    },
    'gumyo': {
        isHubAuthForwarded: true,
        hasNonce: true,
        hasSubdomainsOutsideApp: true,
        hasHubUserAdmin: true,
        getResponseHeaders: ({ pathname, nonce }) => ({
            'Content-Security-Policy': createContentSecurityPolicy({
                script: [`'nonce-${nonce}'`, "'strict-dynamic'", ...DEVELOPMENT_SCRIPT_SOURCES],
                style: [INLINE],
                img: ['data:', 'blob:', getHubOrigin(), ...STORAGE_FILE_HOSTS, ...STORAGE_AVATAR_HOSTS],
                connect: [getHubOrigin()],
                font: [],
                frame: getDriveDownloadSources(),
            }),
            ...(GUMYO_CONSOLE_PATH.test(pathname) ? { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow' } : {}),
        }),
    },
    'iidx-rank': { hubApiPrefix: '/api/iidx', resolveLocale: createLocaleRewriter({ routing }) },
    'keyboard-studio': {},
    'luck': {
        getResponseHeaders: () => ({
            'Content-Security-Policy': createContentSecurityPolicy({
                script: [...PAGE_SCRIPT_SOURCES, ...ANALYTICS_SCRIPT_SOURCES],
                style: [INLINE],
                img: ['data:', ...ANALYTICS_IMAGE_SOURCES],
                connect: ANALYTICS_CONNECT_SOURCES,
                font: [],
            }),
        }),
    },
    'mail': {
        isHubAuthForwarded: true,
        resolveLocale: createPrefixedLocaleRewriter('mail'),
        getResponseHeaders: () => ({
            'Content-Security-Policy': createContentSecurityPolicy({
                script: PAGE_SCRIPT_SOURCES,
                style: [INLINE, 'https:'],
                font: ['data:', 'https:'],
                img: MAIL_MEDIA_SOURCES,
                media: MAIL_MEDIA_SOURCES,
                connect: [getHubOrigin()],
                worker: ['blob:'],
                frame: [],
            }),
        }),
    },
    'memo': {
        isHubAuthForwarded: true,
        hasNonce: true,
        resolveLocale: createCookieLocaleReader({ cookieName: 'memo-locale', defaultLocale: SITES.memo.defaultLocale }),
        session: { protectedPatterns: [MEMO_APP_PATH], loginPath: '/login' },
        getResponseHeaders: ({ pathname, nonce }) => ({
            'Content-Security-Policy': createContentSecurityPolicy(
                {
                    script: [`'nonce-${nonce}'`, "'strict-dynamic'", WEB_ASSEMBLY, ...DEVELOPMENT_SCRIPT_SOURCES],
                    style: [INLINE],
                    img: ['data:', ...getDriveDownloadSources(), ...STORAGE_AVATAR_HOSTS, ...APPLE_MAPS_SOURCES],
                    media: ['blob:', ...getDriveDownloadSources()],
                    connect: [
                        ...new Set([getHubOrigin(), new URL(getHubUploadUrl()).origin]),
                        SIGNED_FILE_HOST,
                        EXCHANGE_RATE_ORIGIN,
                        ...LOCAL_MODEL_HOSTS,
                        ...APPLE_MAPS_SOURCES,
                    ],
                    font: [],
                    frame: ['blob:', ...getDriveDownloadSources(), ...EMBED_ORIGINS],
                    worker: APPLE_MAPS_SOURCES,
                    manifest: [],
                },
                { isEmbeddable: MEMO_EMBED_PATH.test(pathname) },
            ),
            ...(MEMO_EMBED_PATH.test(pathname) ? { 'X-Frame-Options': null } : {}),
            ...SERVICE_WORKER_FILE_HEADERS[pathname],
            ...(MEMO_APP_PATH.test(pathname)
                ? {
                      'Cache-Control': 'private, no-store',
                      'X-Robots-Tag': 'noindex, nofollow',
                      'Permissions-Policy': CAPTURING_PERMISSIONS_POLICY,
                  }
                : {}),
        }),
    },
    'portfolio': {
        movedPaths: [
            { pattern: /^((?:\/(?:ko|ja))?)\/(?:01-bblog|03-badge|07-trender|08-calendar)$/, destination: '$1/20-gumyo-net' },
            { pattern: /^((?:\/(?:ko|ja))?)\/05-scrollbar-toc$/, destination: '$1/21-sharpening' },
        ],
        resolveLocale: createPrefixedLocaleRewriter('portfolio'),
    },
    'rbms': {
        hubApiPrefix: '/api/rbms',
        hubFilePattern: /^\/tables\/[\w-]+\/(?:header|data)\.json$/,
        resolveLocale: createLocaleRewriter({ routing }),
        session: {
            sessionCookieName: 'rbms.session',
            protectedPatterns: [/^\/(?:settings|admin|folders|ai)(?:\/|$)/],
            loginPath: '/login',
        },
        getResponseHeaders: () => ({
            'Content-Security-Policy': createContentSecurityPolicy({
                script: PAGE_SCRIPT_SOURCES,
                style: [INLINE],
                img: ['data:', 'blob:'],
                connect: [],
                font: ['data:'],
            }),
        }),
    },
    'resume': { isHubAuthForwarded: true },
    'rirekisyo': {
        isHubAuthForwarded: true,
        session: { protectedPatterns: [/^\/$/, /^\/resume\//], loginPath: '/login', isNextPathOmitted: true },
    },
    'scan-cropper': {
        resolveLocale: createLocaleRewriter({
            routing: createLocaleRouting({
                defaultLocale: SITES['scan-cropper'].defaultLocale,
                localeDetection: false,
                localeCookie: false,
                alternateLinks: false,
            }),
            redirectStatus: 308,
        }),
        getResponseHeaders: ({ pathname, isProductionHost }) => ({
            'Content-Security-Policy': createContentSecurityPolicy(
                {
                    script: [INLINE, EVAL],
                    style: [INLINE],
                    img: ['data:', 'blob:'],
                    connect: [],
                    font: ['data:'],
                    media: ['blob:'],
                    worker: ['blob:'],
                    child: ['blob:'],
                    manifest: [],
                },
                { shouldUpgradeInsecureRequests: isProductionHost },
            ),
            ...SERVICE_WORKER_FILE_HEADERS[pathname],
        }),
    },
    'storage': {
        isHubAuthForwarded: true,
        resolveLocale: createCookieLocaleReader({
            cookieName: 'storage-locale',
            defaultLocale: SITES.storage.defaultLocale,
            renamedValues: { jp: 'ja' },
        }),
        getResponseHeaders: () => ({
            'Content-Security-Policy': createContentSecurityPolicy({
                script: PAGE_SCRIPT_SOURCES,
                style: [INLINE],
                img: ['blob:', 'data:', getHubOrigin(), ...STORAGE_FILE_HOSTS, ...STORAGE_AVATAR_HOSTS],
                connect: [...new Set([getHubUrl(), getHubUploadUrl()].map((url) => new URL(url).origin)), ...STORAGE_FILE_HOSTS],
                font: [],
                frame: getDriveDownloadSources(),
            }),
        }),
    },
    'trender': {
        isHubAuthForwarded: true,
        hasNonce: true,
        getResponseHeaders: ({ isProductionHost, nonce }) => ({
            'Content-Security-Policy': createContentSecurityPolicy(
                {
                    script: [`'nonce-${nonce}'`, ...ANALYTICS_SCRIPT_SOURCES, ...DEVELOPMENT_SCRIPT_SOURCES],
                    style: [INLINE],
                    img: ['https:', 'data:'],
                    connect: [getHubOrigin(), ...ANALYTICS_CONNECT_SOURCES],
                    font: [],
                },
                { shouldUpgradeInsecureRequests: isProductionHost },
            ),
        }),
    },
    'trip': {
        hubApiPrefix: '/api/trip',
        movedPaths: [
            { pattern: new RegExp(`^((?:/(?:${LOCALES.join('|')}))?)/(?:signup|verify-email)$`), destination: '$1/login' },
            { pattern: /^\/api\/auth\/(?:callback\/[^/]+|verify-email)$/, destination: '/login' },
        ],
        resolveLocale: createLocaleRewriter({ routing }),
        dottedPagePattern: new RegExp(`^(?:/(?:${LOCALES.join('|')}))?/u/[^/]+$`),
        session: {
            protectedPatterns: [/^\/trips(?:\/|$)/, /^\/settings(?:\/|$)/, /^\/boards\/[^/]+\/new$/, /^\/boards\/[^/]+\/[^/]+\/edit$/],
            loginPath: '/login',
        },
    },
}
