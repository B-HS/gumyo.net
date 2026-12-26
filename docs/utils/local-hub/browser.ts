import { resolve } from 'node:path'
import { type BrowserContext, chromium, type Page } from 'playwright-core'
import { hasSession } from './session'
import { type AppSide, createSlot, readReport, type Role, type SlotReport } from './slot'

export const THEMES = ['light', 'dark'] as const
export type Theme = (typeof THEMES)[number]

const RESOLVER_RULES = 'MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE *.localhost, EXCLUDE 127.0.0.1'
const LOCAL_ADDRESS = /^(?:https?|wss?):\/\/(?:(?:[^/:]+\.)?localhost|127\.0\.0\.1)(?::|\/|$)/
const NETWORK_ADDRESS = /^(?:https?|wss?):/
const SIGNED_FILE_HOST = /\.r2\.cloudflarestorage\.com$/
const FILE_PATH = '/__files'
const SIGNED_DISPOSITION = 'response-content-disposition'
const STATISTICS = /va\.vercel-scripts\.com\/|\/_vercel\//
const THEME_KEYS = ['theme', 'iidx-rank-theme', 'rbms-theme']
const THEME_COOKIES = ['admin_theme', 'manage_theme']
const IGNORED_FAILURE = 'net::ERR_ABORTED'
const RESOURCE_ERROR = 'Failed to load resource'
const HTTP_ERROR = 400
const DESKTOP_WIDTH = 1440
const DESKTOP_HEIGHT = 900
const PHONE_HEIGHT = 844
const PHONE_MAX_WIDTH = 500
const PAGE_TIMEOUT_MS = 120_000

export const HIDE_DEV_TOOLS = 'nextjs-portal, .tsqd-parent-container { display: none !important; }'

export type SessionOptions = {
    slot: number
    app: AppSide
    role?: Role
    width?: number
    theme?: Theme
    locale?: string
}

type Problems = { consoleErrors: string[]; failedRequests: string[]; blockedRequests: string[] }

const createProblems = (): Problems => ({ consoleErrors: [], failedRequests: [], blockedRequests: [] })

export const launchBrowser = async () => chromium.launch({ headless: true, args: [`--host-resolver-rules=${RESOLVER_RULES}`] })

const guardContext = async (context: BrowserContext, hubOrigin: string, getProblems: () => Problems) => {
    await context.route(
        (url) => NETWORK_ADDRESS.test(url.href) && !LOCAL_ADDRESS.test(url.href),
        async (route) => {
            const url = new URL(route.request().url())
            if (!SIGNED_FILE_HOST.test(url.hostname)) {
                if (!STATISTICS.test(url.href)) getProblems().blockedRequests.push(url.href)
                return route.abort('blockedbyclient')
            }
            const response = await fetch(`${hubOrigin}${FILE_PATH}${url.pathname}`)
            const disposition = url.searchParams.get(SIGNED_DISPOSITION)
            return route.fulfill({
                status: response.status,
                headers: {
                    ...Object.fromEntries(response.headers),
                    'access-control-allow-origin': '*',
                    ...(disposition !== null && { 'content-disposition': disposition }),
                },
                body: Buffer.from(await response.arrayBuffer()),
            })
        },
    )
}

const watchPage = (page: Page, getProblems: () => Problems) => {
    const isBlocked = (url: string) => NETWORK_ADDRESS.test(url) && !LOCAL_ADDRESS.test(url)
    page.on('pageerror', (error) => getProblems().consoleErrors.push(String(error)))
    page.on('console', (message) => {
        const text = message.text()
        if (message.type() === 'error' && !text.startsWith(RESOURCE_ERROR) && !STATISTICS.test(text)) getProblems().consoleErrors.push(text)
    })
    page.on('response', (response) => {
        const isDocument = response.request().isNavigationRequest() && response.frame() === page.mainFrame()
        if (response.status() >= HTTP_ERROR && !isDocument && !STATISTICS.test(response.url())) {
            getProblems().failedRequests.push(`${response.status()} ${response.request().method()} ${response.url()}`)
        }
    })
    page.on('requestfailed', (request) => {
        const reason = request.failure()?.errorText ?? ''
        if (reason !== IGNORED_FAILURE && !isBlocked(request.url()))
            getProblems().failedRequests.push(`${reason} ${request.method()} ${request.url()}`)
    })
}

export const openSession = async ({ slot, app, role = 'guest', width = DESKTOP_WIDTH, theme = 'light', locale = 'ko-KR' }: SessionOptions) => {
    const report = await readReport(slot, [app])
    const origin = report[app]
    if (origin === null) throw new Error(`slot ${slot} 에 ${app} 앱이 떠 있지 않다`)
    const storageState = report.accounts[role]
    if (storageState === undefined) throw new Error(`${report.site} 에는 ${role} 계정이 없다`)
    const slotInfo = createSlot(slot, report.site)
    if (role !== 'guest' && !(await hasSession(slotInfo, app, role))) {
        throw new Error(`${app} 앱에 ${role} 세션이 없다. 로그아웃해서 지워졌으면 stop 하고 다시 start 한다`)
    }

    const state = { problems: createProblems() }
    const getProblems = () => state.problems
    const browser = await launchBrowser()
    const isPhone = width <= PHONE_MAX_WIDTH
    const context = await browser.newContext({
        baseURL: origin,
        storageState,
        viewport: { width, height: isPhone ? PHONE_HEIGHT : DESKTOP_HEIGHT },
        hasTouch: isPhone,
        isMobile: isPhone,
        colorScheme: theme,
        reducedMotion: 'reduce',
        locale,
        timezoneId: 'Asia/Seoul',
        acceptDownloads: true,
    })
    context.setDefaultNavigationTimeout(PAGE_TIMEOUT_MS)
    await context.addCookies(THEME_COOKIES.map((name) => ({ name, value: theme, url: origin })))
    await context.addInitScript(
        ({ keys, value }) => {
            try {
                keys.forEach((key) => localStorage.setItem(key, value))
            } catch {
                return
            }
        },
        { keys: THEME_KEYS, value: theme },
    )
    await context.addInitScript((css) => {
        const styles = new CSSStyleSheet()
        styles.replaceSync(css)
        document.adoptedStyleSheets = [...document.adoptedStyleSheets, styles]
    }, HIDE_DEV_TOOLS)
    await guardContext(context, slotInfo.origins.hub, getProblems)
    const page = await context.newPage()
    watchPage(page, getProblems)

    const takeProblems = () => {
        const { problems } = state
        state.problems = createProblems()
        return problems
    }

    return { app, browser, context, page, origin, takeProblems, close: () => browser.close() }
}

export type Session = Awaited<ReturnType<typeof openSession>>

export const getCompareDirectory = ({ logs, site }: SlotReport, name: string) => resolve(logs, '../compare', site, name)
