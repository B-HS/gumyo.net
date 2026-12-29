import { resolve } from 'node:path'
import { Glob } from 'bun'
import { getSiteConfig, getSiteRoot, OWNER, SITE_IDS, SITES, type SiteId } from '@shared/constants/site'
import type { SiteTheme } from '@shared/constants/site-theme'
import { type Locale, LOCALES } from '@shared/i18n/locale'
import { SHARPENING_LABELS } from '@shared/i18n/sharpening-labels'
import { getSiteLocales } from '@shared/lib/seo/localized-url'

const DEFAULT_BASE_URL = 'http://localhost:3000'
const PUBLIC_DIR = resolve(import.meta.dir, '../../../public')
const SHARED_DIR = resolve(import.meta.dir, '../../../src/shared')
const MISSING_PATH = '/site-check-missing'
const MISSING_PATHS = [MISSING_PATH, `${MISSING_PATH}.png`, `${MISSING_PATH}/a.png`]
const BROKEN_PATHS = ['/100%', '/%E9']
const UNKNOWN_HOST = 'unknown.example.test'
const REDIRECT_STATUSES = [301, 302, 303, 307, 308]
const PERMANENT_REDIRECT = 308
const MAX_REDIRECTS = 3
const IMAGE_WIDTH = 640
const IMAGE_QUALITY = 75
const MISSING_PAGE_ROBOTS = '<meta name="robots" content="noindex, nofollow"/>'
const MIN_MESSAGE_LENGTH = 10
const BARE_KEYWORD = /^[a-z]+$/
const FALLBACK_NOT_FOUND_TITLE = '페이지를 찾을 수 없습니다'
const HSTS = 'strict-transport-security'
const CSP = 'content-security-policy'

const COMMON_HEADERS = {
    'x-frame-options': 'DENY',
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'strict-origin-when-cross-origin',
    'permissions-policy': 'camera=(), microphone=(), geolocation=()',
}
const SITES_WITH_CSP: readonly SiteId[] = ['gumyo', 'luck', 'mail', 'memo', 'rbms', 'scan-cropper', 'storage', 'trender']
const SITES_WITHOUT_SUBDOMAIN_HSTS: readonly SiteId[] = ['gumyo']
const SITES_WITHOUT_INDEXING: readonly SiteId[] = ['mail', 'memo', 'rirekisyo', 'trender']
const SITES_WITH_COOKIE_LOCALE: readonly SiteId[] = ['memo', 'storage']
const SITES_WITH_REQUIRED_PREFIX: readonly SiteId[] = ['mail', 'portfolio']
const SITE_TITLE_NAMES: Partial<Record<SiteId, string>> = { portfolio: OWNER.name }
const DEFAULT_ICON_COUNT = 1
const SITE_ICON_COUNTS: Partial<Record<SiteId, number>> = { 'rbms': 2, 'scan-cropper': 3 }
const TRANSLATED_SITES: readonly SiteId[] = ['iidx-rank', 'mail', 'portfolio', 'rbms', 'trip']

type SiteDocument = { palette: string; fixedTheme: string; theme: SiteTheme | null }

const UNDEFINED_PROP = '$undefined'
const DEFAULT_THEME: SiteTheme = { storageKey: 'theme', defaultTheme: 'system' }
const DEFAULT_DOCUMENT: SiteDocument = { palette: 'neutral', fixedTheme: UNDEFINED_PROP, theme: DEFAULT_THEME }
const SITE_DOCUMENTS: Partial<Record<SiteId, Partial<SiteDocument>>> = {
    'calendar': { theme: { ...DEFAULT_THEME, hasHotkey: true } },
    'iidx-rank': { theme: { storageKey: 'iidx-rank-theme', defaultTheme: 'dark' } },
    'portfolio': { theme: { ...DEFAULT_THEME, hasHotkey: true } },
    'rbms': { theme: { storageKey: 'rbms-theme', defaultTheme: 'dark' } },
    'resume': { fixedTheme: 'light', theme: null },
    'scan-cropper': { palette: 'warm', fixedTheme: 'light', theme: null },
    'memo': { theme: undefined },
    'storage': { theme: undefined },
    'trip': { theme: { ...DEFAULT_THEME, hasHotkey: true } },
}

const NONCE_SOURCE = /'nonce-([^']+)'/
const SCRIPT_TAG = /<script[^>]*>/g
const FLIGHT_CHUNK = /self\.__next_f\.push\(\[1,"((?:[^"\\]|\\.)*)"\]\)/g
const SITE_HTML = /"html",null,\{"lang":"([^"]*)"[^{}]*"data-palette":"([^"]*)"[^{}]*"data-theme":"([^"]*)","className":"[^$"]/
const PROVIDER_THEME = /,null,\{"theme":(null|\{[^{}]*\}|"\$[^"]*")/
const SHARED_THEME = /,null,\{"theme":(\{[^{}]*\})/
const ICON_LINK = /<link rel="icon" href="([^"]*)"/g

type Catalog = { site: SiteId; locale: Locale; messages: string[] }

const baseUrl = Bun.argv[2] ?? DEFAULT_BASE_URL
const problems: string[] = []

const check = (isOk: boolean, message: string) => {
    if (!isOk) problems.push(message)
}

const send = (host: string, path: string, headers: Record<string, string> = {}) =>
    fetch(new URL(path, baseUrl), { redirect: 'manual', headers: { ...headers, host } })

const readTitle = (html: string) => (/<title>([^<]*)/.exec(html)?.[1] ?? '').replaceAll('&amp;', '&')

const readFlight = (html: string) =>
    [...html.matchAll(FLIGHT_CHUNK)]
        .map(([, chunk]) => chunk)
        .join('')
        .replaceAll('\\"', '"')

const readTheme = (flight: string, start: number) => {
    const theme = PROVIDER_THEME.exec(flight.slice(start))?.[1]
    return theme?.startsWith('"$') ? SHARED_THEME.exec(flight)?.[1] : theme
}

const checkHeaders = (site: SiteId | null, isProduction: boolean, label: string, { headers }: Response) => {
    Object.entries(COMMON_HEADERS).forEach(([name, value]) => check(headers.get(name) === value, `${label}: ${name} 이 ${headers.get(name)}`))

    const hsts = headers.get(HSTS)
    check((hsts !== null) === isProduction, `${label}: HSTS 가 ${hsts}`)
    if (site === null) return

    check(!isProduction || hsts?.includes('includeSubDomains') === !SITES_WITHOUT_SUBDOMAIN_HSTS.includes(site), `${label}: HSTS 가 ${hsts}`)
    check(headers.has(CSP) === SITES_WITH_CSP.includes(site), `${label}: CSP 가 ${headers.get(CSP)}`)
}

const readNonce = ({ headers }: Response) => NONCE_SOURCE.exec(headers.get(CSP) ?? '')?.[1]

const checkScripts = (label: string, response: Response, html: string) => {
    const nonce = readNonce(response)
    const scripts = html.match(SCRIPT_TAG) ?? []
    const isAllowed = nonce === undefined || (scripts.length > 0 && scripts.every((script) => script.includes(`nonce="${nonce}"`)))
    check(isAllowed, `${label}: CSP 의 nonce 가 없는 스크립트가 있다`)
}

const checkHost = async (site: SiteId, host: string) => {
    const { defaultLocale, localePathPrefix, name, origin } = getSiteConfig(site)
    const isProduction = new URL(origin).hostname === host
    const missingPath = `${localePathPrefix[defaultLocale] ?? ''}${MISSING_PATH}`
    const otherSite = SITE_IDS.find((id) => id !== site) ?? site

    const missing = await send(host, missingPath)
    const html = await missing.text()
    const title = readTitle(html)
    check(missing.status === 404 && title.endsWith(`| ${SITE_TITLE_NAMES[site] ?? name}`), `${host}${missingPath}: ${missing.status} "${title}"`)
    check(html.includes(MISSING_PAGE_ROBOTS), `${host}${missingPath}: ${MISSING_PAGE_ROBOTS} 가 없다`)
    check(!html.includes('content="index, follow"'), `${host}${missingPath}: 없는 화면을 검색에 넣는다`)
    checkHeaders(site, isProduction, `${host}${missingPath}`, missing)
    checkScripts(`${host}${missingPath}`, missing, html)

    const home = await send(host, '/')
    checkScripts(`${host}/`, home, await home.text())

    const isMoved = (path: string) => SITES_WITH_REQUIRED_PREFIX.includes(site) && !path.includes('.')
    for (const path of MISSING_PATHS.filter((path) => !isMoved(path))) {
        const response = await send(host, path)
        check(response.status === 404 && readTitle(await response.text()) !== '', `${host}${path}: ${response.status}, 제목이 없거나 404 가 아니다`)
        check(!response.headers.get('cache-control')?.includes('s-maxage'), `${host}${path}: 404 를 저장한다`)
    }

    for (const path of BROKEN_PATHS) {
        const response = await send(host, path)
        check(response.status === 404, `${host}${path}: ${response.status}`)
        checkHeaders(site, isProduction, `${host}${path}`, response)
        checkScripts(`${host}${path}`, response, await response.text())
    }

    const slash = await send(host, `${MISSING_PATH}/`)
    check(
        slash.status === PERMANENT_REDIRECT && slash.headers.get('location') === MISSING_PATH,
        `${host}${MISSING_PATH}/: ${slash.status} ${slash.headers.get('location')}`,
    )
    checkHeaders(site, isProduction, `${host}${MISSING_PATH}/`, slash)

    for (const path of ['/sites', getSiteRoot(site), getSiteRoot(otherSite), `${getSiteRoot(otherSite)}/robots.txt`]) {
        const response = await send(host, path)
        const internalHtml = await response.text()
        const internalTitle = readTitle(internalHtml)
        const isOwnNotFound = readNonce(response) === undefined ? !internalTitle.includes('|') : internalTitle === title
        check(response.status === 404 && isOwnNotFound, `${host}${path}: ${response.status} "${internalTitle}"`)
        checkScripts(`${host}${path}`, response, internalHtml)
    }

    const robots = await send(host, '/robots.txt')
    const rules = await robots.text()
    check(robots.status === 200 && rules.includes('User-Agent:') && !rules.includes('/sites/'), `${host}/robots.txt: ${robots.status}`)
    check(
        rules.split('\n\n')[0].split('\n').includes('Disallow: /') === SITES_WITHOUT_INDEXING.includes(site),
        `${host}/robots.txt: 전체를 막는지가 다르다`,
    )

    for (const icon of ['favicon.ico', 'icon.svg']) {
        const file = Bun.file(`${PUBLIC_DIR}${getSiteRoot(site)}/${icon}`)
        if (!(await file.exists())) continue
        const response = await send(host, `/${icon}`)
        const isSame = Buffer.from(await response.arrayBuffer()).equals(Buffer.from(await file.arrayBuffer()))
        check(response.status === 200 && isSame, `${host}/${icon}: ${response.status}, 파일과 ${isSame ? '같다' : '다르다'}`)
    }
}

const checkDocument = async (site: SiteId) => {
    const { defaultLocale, localePathPrefix } = getSiteConfig(site)
    const { palette, fixedTheme, theme } = { ...DEFAULT_DOCUMENT, ...SITE_DOCUMENTS[site] }
    const host = `${site}.localhost`

    for (const locale of Object.keys(localePathPrefix).length === 0 ? LOCALES : getSiteLocales(site)) {
        const prefix = localePathPrefix[locale]
        const path = `${prefix ?? ''}${MISSING_PATH}`
        const language = prefix !== undefined || SITES_WITH_COOKIE_LOCALE.includes(site) ? locale : defaultLocale
        const html = await (await send(host, path, { 'accept-language': locale })).text()
        const flight = readFlight(html)
        const layout = SITE_HTML.exec(flight)
        const actual = [...(layout?.slice(1) ?? []), readTheme(flight, layout?.index ?? 0)].join(' ')
        const expected = [language, palette, fixedTheme, JSON.stringify(theme)].join(' ')
        check(actual === expected, `${host}${path} (${locale}): layout 이 ${actual}, 기대한 값은 ${expected}`)

        const icons = [...html.matchAll(ICON_LINK)].map(([, href = '']) => href)
        check(
            icons.length === (SITE_ICON_COUNTS[site] ?? DEFAULT_ICON_COUNT) && icons.every((href) => href.startsWith('/')),
            `${host}${path}: 아이콘 링크가 ${icons.join(', ')}`,
        )
        for (const icon of icons.filter((href) => href.startsWith('/'))) {
            const response = await send(host, icon)
            check(response.status === 200, `${host}${path}: 아이콘 ${icon} 이 ${response.status}`)
        }
    }
}

const follow = async (host: string, start: string, language: string, hasCookies: boolean) => {
    const cookies = new Map<string, string>()
    const trail = [start]

    while (trail.length <= MAX_REDIRECTS + 1) {
        const cookie = [...cookies].map(([name, value]) => `${name}=${value}`).join('; ')
        const path = trail.at(-1) ?? start
        const response = await send(host, path, { 'accept-language': language, ...(cookie === '' ? {} : { cookie }) })
        if (hasCookies)
            new Bun.CookieMap(
                response.headers
                    .getSetCookie()
                    .map((line) => line.split(';')[0])
                    .join('; '),
            ).forEach((value, name) => cookies.set(name, value))
        if (!REDIRECT_STATUSES.includes(response.status)) return { trail, isSettled: true }
        trail.push(response.headers.get('location') ?? '')
    }

    return { trail, isSettled: false }
}

const checkLocaleRedirects = async (site: SiteId) => {
    const { localePathPrefix } = getSiteConfig(site)
    if (Object.keys(localePathPrefix).length === 0) return

    const starts = ['/', ...LOCALES.map((locale) => `/${locale}`), ...LOCALES.map((locale) => `/${locale}${MISSING_PATH}?a=1`)]
    for (const [start, language, hasCookies] of starts.flatMap((path) =>
        LOCALES.flatMap((locale) => [true, false].map((has) => [path, locale, has] as const)),
    )) {
        const { trail, isSettled } = await follow(`${site}.localhost`, start, language, hasCookies)
        const label = `${site} ${language}${hasCookies ? '' : ' 쿠키 없음'}: ${trail.join(' -> ')}`
        check(isSettled, `${label}: 이동이 끝나지 않는다`)
        check(!trail.some((path) => path.includes('/sites/') || !path.startsWith('/')), `${label}: 공개 경로가 아니다`)
    }
}

const listTexts = (value: unknown): string[] => {
    if (typeof value === 'string') return [value]
    return typeof value === 'object' && value !== null ? Object.values(value).flatMap(listTexts) : []
}

const readMessages = async (path: string) => listTexts(await Bun.file(resolve(SHARED_DIR, path)).json())

const readCatalog = async (site: SiteId, locale: Locale): Promise<Catalog> => ({
    site,
    locale,
    messages: [...(await readMessages(`${site}/messages/${locale}.json`)), ...(await readMessages(`messages/common/${locale}.json`))],
})

const checkMessages = async () => {
    const catalogs = await Promise.all(TRANSLATED_SITES.flatMap((site) => getSiteLocales(site).map((locale) => readCatalog(site, locale))))

    for (const { site, locale, messages } of catalogs) {
        const path = `${getSiteConfig(site).localePathPrefix[locale]}${MISSING_PATH}`
        const html = await (await send(`${site}.localhost`, path, { 'accept-language': locale })).text()
        const hasText = (text: string) => html.includes(`\\"${text}\\"`) || html.includes(`>${text}<`)
        const isComparable = (text: string) =>
            text.length >= MIN_MESSAGE_LENGTH && text !== FALLBACK_NOT_FOUND_TITLE && !BARE_KEYWORD.test(text) && !/["\\&<{]/.test(text)
        const componentLabels = listTexts(SHARPENING_LABELS[locale])
        const mixed = catalogs
            .flatMap((catalog) => catalog.messages)
            .filter((text) => isComparable(text) && !messages.includes(text) && !componentLabels.includes(text))
            .filter(hasText)

        check(messages.filter(isComparable).some(hasText), `${site}${path}: 자기 문구가 없다`)
        check(mixed.length === 0, `${site}${path}: 다른 문구가 섞였다: ${mixed.slice(0, 3).join(', ')}`)
    }
}

const checkUnknownHost = async () => {
    for (const path of ['/', '/robots.txt', '/favicon.ico', '/sites/trip/ko']) {
        const response = await send(UNKNOWN_HOST, path)
        check(response.status === 404, `${UNKNOWN_HOST}${path}: ${response.status}`)
        checkHeaders(null, false, `${UNKNOWN_HOST}${path}`, response)
    }

    const health = await send(UNKNOWN_HOST, '/api/health')
    check(health.status === 200, `/api/health: ${health.status}`)
}

const checkOptimizedImage = async () => {
    const [image] = await Array.fromAsync(new Glob('sites/**/*.{png,jpg,jpeg,webp}').scan({ cwd: PUBLIC_DIR }))
    if (image === undefined) return '없음'

    const url = `/_next/image?url=${encodeURIComponent(`/${image}`)}&w=${IMAGE_WIDTH}&q=${IMAGE_QUALITY}`
    const response = await send(new URL(SITES.trip.origin).hostname, url, { accept: 'image/webp' })
    check(
        response.status === 200 && response.headers.get('content-type') === 'image/webp',
        `${url}: ${response.status} ${response.headers.get('content-type')}`,
    )
    return image
}

const homes = await Promise.all(
    SITE_IDS.map(async (site) => {
        await Promise.all([`${site}.localhost`, new URL(SITES[site].origin).hostname].map((host) => checkHost(site, host)))
        await checkDocument(site)
        await checkLocaleRedirects(site)
        const home = await send(`${site}.localhost`, '/')
        return `${site.padEnd(16)} / ${home.status}`
    }),
)
await checkMessages()
await checkUnknownHost()
const image = await checkOptimizedImage()

console.log(`${homes.join('\n')}\n최적화한 그림: ${image}`)
if (problems.length > 0) {
    console.error(`\n${problems.join('\n')}\n\n문제 ${problems.length}건`)
    process.exit(1)
}
console.log('문제 없음')
