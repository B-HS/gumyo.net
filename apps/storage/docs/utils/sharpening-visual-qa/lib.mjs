import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { isAbsolute, resolve } from 'node:path'

export const QA_DIR = new URL('./', import.meta.url).pathname
export const BASE = process.env.QA_BASE ?? 'http://localhost:3977'
export const MOCK = process.env.QA_MOCK ?? 'http://localhost:3978'

/** Resolves a shots folder (relative to this folder) and makes sure it exists. Returns a path ending with '/'. */
export const shotsDir = (folder = process.env.QA_SHOTS ?? 'shots') => {
    const dir = isAbsolute(folder) ? folder : resolve(QA_DIR, folder)
    mkdirSync(dir, { recursive: true })
    return dir.endsWith('/') ? dir : `${dir}/`
}

export const VIEWPORTS = {
    380: { width: 380, height: 800 },
    768: { width: 768, height: 1024 },
    1024: { width: 1024, height: 768 },
    1280: { width: 1280, height: 800 },
    1920: { width: 1920, height: 1080 },
    2560: { width: 2560, height: 1440 },
    3840: { width: 3840, height: 2160 },
}
export const WIDTHS = [380, 768, 1024, 1280, 1920]
export const THEMES = ['dark', 'light']
export const MOBILE_HEADER_MAX_WIDTH = 767
export const expectedHeaderHeight = (width) => (width <= MOBILE_HEADER_MAX_WIDTH ? 40 : 44)
export const SUB_BAR_HEIGHT = 40
export const RAIL_WIDTH = 256
export const CONTEXT_PANEL_WIDTH = 320
export const MAX_FONT_WEIGHT = 600
export const TOUCH_MIN = 44
export const SMALL_CONTROL_MAX = 28
/** VirtualScroll thumbs stay visible hideDelayMs (1200ms default) after hover / scroll; wait that out after parking the pointer. */
export const PARK_POINTER_SETTLE_MS = 1500

/** Expected corner radius per data-slot (Sharpening RULES 1 / showcase e2e/support/radius.ts RADIUS_TOKEN_BY_SLOT, micro mode). */
export const RADIUS_POLICY = {
    control: 2,
    thumb: 1,
    structure: 0,
    controlSlots: ['button', 'badge', 'input', 'textarea', 'checkbox', 'radio-group-item', 'switch', 'kbd', 'alert', 'avatar', 'bubble', 'attachment', 'input-group', 'toggle-group', 'popover-trigger', 'tooltip-content', 'toggle', 'dropdown-menu-item', 'dropdown-menu-checkbox-item', 'dropdown-menu-radio-item', 'context-menu-item', 'menubar-item', 'select-item', 'select-trigger', 'native-select', 'radio-group-indicator', 'dialog-close', 'sheet-close', 'drawer-close'],
    thumbSlots: ['switch-thumb', 'slider-thumb', 'virtual-scroll-thumb-x', 'virtual-scroll-thumb-y'],
    barSizes: ['bar', 'bar-sm', 'bar-icon'],
    barVariant: 'flush',
}

/** Surfaces allowed to own an elevation shadow (RULES 4: floating surfaces + floating scroll button). Toasts are not in the list. */
export const SHADOW_OWNER_SELECTOR = [
    'dialog-content',
    'alert-dialog-content',
    'sheet-content',
    'drawer-content',
    'popover-content',
    'hover-card-content',
    'dropdown-menu-content',
    'context-menu-content',
    'menubar-content',
    'select-content',
    'navigation-menu-content',
    'tooltip-content',
]
    .map((slot) => `[data-slot=${slot}]`)
    .join(',')
export const FLOATING_SCROLL_BUTTON_SELECTOR = '[data-slot=go-to-top]'

export const OVERLAY_SELECTOR = [
    '[data-radix-popper-content-wrapper]',
    '[role=dialog]',
    '[role=alertdialog]',
    '[role=tooltip]',
    '[role=menu]',
    '[role=listbox]',
    '[data-sonner-toaster]',
    '[data-slot=tooltip-content]',
    '[data-slot=sheet-content]',
    '[data-slot=sheet-overlay]',
    '[data-slot=dialog-content]',
    '[data-slot=dialog-overlay]',
    '[data-slot=alert-dialog-content]',
    '[data-slot=alert-dialog-overlay]',
    '[data-slot=popover-content]',
    '[data-slot=dropdown-menu-content]',
    '[data-slot=context-menu-content]',
].join(',')
export const DEV_CHROME_SELECTOR = 'nextjs-portal,.tsqd-parent-container,[data-nextjs-toast],[data-next-badge-root]'

const HIDE_DEV_CHROME_CSS = `${DEV_CHROME_SELECTOR}{display:none!important}`

export const launch = async () => chromium.launch({ headless: true })

/**
 * Opens an isolated browser context for the storage app.
 * - Every request whose host is not localhost is aborted and recorded in context.qa.blocked.
 * - mock_session / mock_scope cookies are set (scope isolates mock write state per context).
 * - theme is written to next-themes' localStorage key `theme` before any page script runs (no effect until the app wires next-themes).
 * - coarse=true emulates a touch device (hasTouch + isMobile) so `(pointer: coarse)` matches.
 */
export const openContext = async (
    browser,
    {
        width = 1280,
        height,
        theme = 'light',
        coarse = false,
        locale = 'ko',
        cookies = {},
        session = 'user',
        storage = {},
        scope = randomUUID(),
        deviceScaleFactor = 1,
        hideDevChrome = true,
        reducedMotion,
    } = {},
) => {
    const viewport = { ...(VIEWPORTS[width] ?? { width, height: 800 }), ...(height ? { height } : {}) }
    const context = await browser.newContext({
        viewport,
        colorScheme: theme === 'dark' ? 'dark' : 'light',
        hasTouch: coarse,
        isMobile: coarse,
        deviceScaleFactor,
        locale: locale === 'en' ? 'en-US' : locale === 'jp' ? 'ja-JP' : 'ko-KR',
        timezoneId: 'Asia/Seoul',
        serviceWorkers: 'block',
        acceptDownloads: true,
        ...(reducedMotion ? { reducedMotion } : {}),
    })
    context.qa = { scope, blocked: [], apiRequests: [], theme, width, locale, coarse }
    const cookieEntries = Object.entries({ 'storage-locale': locale, ...(session ? { mock_session: session } : {}), mock_scope: scope, ...cookies }).filter(
        ([, value]) => value !== undefined && value !== null,
    )
    await context.addCookies(cookieEntries.map(([name, value]) => ({ name, value: String(value), domain: 'localhost', path: '/' })))
    await context.addInitScript(
        ({ themeValue, entries, css }) => {
            if (window !== window.top) return
            try {
                if (themeValue) window.localStorage.setItem('theme', themeValue)
                for (const [key, value] of entries) window.localStorage.setItem(key, value)
            } catch {}
            if (css) {
                const inject = () => {
                    if (!document.documentElement || document.getElementById('qa-hide-dev-chrome')) return
                    const style = document.createElement('style')
                    style.id = 'qa-hide-dev-chrome'
                    style.textContent = css
                    document.documentElement.appendChild(style)
                }
                inject()
                const observer = new MutationObserver(() => {
                    inject()
                    if (document.body) observer.disconnect()
                })
                observer.observe(document, { childList: true, subtree: true })
                document.addEventListener('DOMContentLoaded', inject)
            }
        },
        { themeValue: theme, entries: Object.entries(storage), css: hideDevChrome ? HIDE_DEV_CHROME_CSS : '' },
    )
    await context.route('**/*', async (route) => {
        const request = route.request()
        const url = new URL(request.url())
        if (url.protocol === 'data:' || url.protocol === 'blob:') return route.continue()
        if (url.hostname === 'localhost' || url.hostname === '127.0.0.1' || url.hostname === '[::1]') {
            if (url.port === new URL(MOCK).port || url.pathname.startsWith('/__mock/')) context.qa.apiRequests.push({ method: request.method(), host: url.host, path: url.pathname })
            return route.continue()
        }
        context.qa.blocked.push({ host: url.host, path: url.pathname.slice(0, 80), type: request.resourceType() })
        return route.abort('blockedbyclient')
    })
    return context
}

const IGNORED_CONSOLE = [
    /net::ERR_BLOCKED_BY_CLIENT/,
    /Download the React DevTools/,
    /\[HMR\]/,
    /\[Fast Refresh\]/,
    /Service Worker registration blocked by Playwright/,
    /Failed to execute 'measure' on 'Performance': .* cannot have a negative time stamp/,
]

/** Collects console errors/warnings and page errors. allowStatus: HTTP statuses expected by the screen (e.g. [404]). */
export const attachConsole = (page, { allowStatus = [] } = {}) => {
    const messages = []
    page.on('console', (message) => {
        const type = message.type()
        if (type !== 'error' && type !== 'warning') return
        const text = message.text().replace(/data:([a-z]+\/[a-z+.-]+);base64,[A-Za-z0-9+/=]{40,}/g, 'data:$1;base64,…')
        if (IGNORED_CONSOLE.some((pattern) => pattern.test(text))) return
        if (allowStatus.some((status) => text.includes(`status of ${status}`))) return
        messages.push({ type, text: text.slice(0, 500), location: message.location()?.url?.slice(0, 120) ?? '' })
    })
    page.on('pageerror', (error) => {
        if (IGNORED_CONSOLE.some((pattern) => pattern.test(String(error)))) return
        messages.push({ type: 'pageerror', text: String(error).slice(0, 500), location: '' })
    })
    return messages
}
export const consoleErrors = (messages) => messages.filter((message) => message.type !== 'warning')

export const settle = async (page, extra = 300, networkTimeout = 8000) => {
    await page.waitForLoadState('networkidle', { timeout: networkTimeout }).catch(() => {})
    await page.evaluate(() => document.fonts?.ready).catch(() => {})
    await page.waitForTimeout(extra)
}

/** True once any element matching the CSS selector is visible (waitForSelector only looks at the first match). */
export const anyVisibleMatch = (page, selector, timeout = 30000) =>
    page
        .waitForFunction(
            (target) =>
                [...document.querySelectorAll(target)].some((element) => {
                    const rect = element.getBoundingClientRect()
                    const style = getComputedStyle(element)
                    return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none'
                }),
            selector,
            { timeout },
        )
        .then(() => true)
        .catch(() => false)

/** Waits for the screen's ready condition (CSS selector string: any match visible, or async (page, timeout) => boolean) and lets network / fonts settle. */
export const waitForApp = async (page, { ready, timeout = 30000, extra = 400, networkTimeout = 8000, waitUntil = 'domcontentloaded' } = {}) => {
    if (waitUntil !== 'commit') await page.waitForLoadState(waitUntil, { timeout }).catch(() => {})
    const isReady = !ready ? true : typeof ready === 'function' ? await ready(page, timeout) : await anyVisibleMatch(page, ready, timeout)
    await settle(page, extra, networkTimeout)
    return isReady
}

/** Puts the document back at the top (an interaction may have scrolled it) and waits out the app's scroll-only chrome (GoToTop, VirtualScroll thumb ~1s). */
export const scrollToTop = async (page) => {
    const scrolled = await page.evaluate(() => window.scrollY).catch(() => 0)
    if (!scrolled) return
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.waitForTimeout(1300)
}

/**
 * Moves the mouse to the empty middle of the main header (top edge, horizontal center) so the last click target does not keep a
 * hover background and no panel's VirtualScroll thumb is shown by hover. (Bottom-left would hover the tree aside after the redesign.)
 */
export const parkPointer = async (page) => {
    const viewport = page.viewportSize()
    if (!viewport) return
    await page.mouse.move(Math.round(viewport.width / 2), 1).catch(() => {})
    await page.waitForTimeout(PARK_POINTER_SETTLE_MS)
}

/** Waits (up to `timeout`) until no VirtualScroll track is shown (`data-visible='true'`), so thumbs that a scroll or resize revealed do not end up in the capture. */
export const waitScrollTracksHidden = (page, timeout = 3000) =>
    page
        .waitForFunction(() => !document.querySelector('[data-slot^=virtual-scroll-track][data-visible=true]'), undefined, { timeout })
        .then(() => true)
        .catch(() => false)

/** Opens a catalog screen (see screens.mjs) in a fresh page: navigates, waits, runs prepare, parks the pointer, scrolls back to the top. Returns { response, isReady, prepareError }. */
export const openScreen = async (page, screen) => {
    const waitUntil = screen.waitUntil ?? 'domcontentloaded'
    if (screen.setup) await screen.setup(page.context())
    const response = await page.goto(`${BASE}${screen.path}`, { waitUntil, timeout: 120000 })
    const isReady = await waitForApp(page, {
        ready: screen.ready,
        timeout: screen.readyTimeout ?? 30000,
        extra: screen.settleMs ?? 400,
        networkTimeout: screen.networkTimeout ?? 8000,
        waitUntil,
    })
    let prepareError = null
    if (screen.prepare) {
        try {
            await screen.prepare(page, page.context())
            await settle(page, screen.afterPrepareMs ?? 250, screen.networkTimeout ?? 5000)
        } catch (error) {
            prepareError = String(error).split('\n')[0].slice(0, 300)
        }
    }
    if (screen.keepPointer !== true) await parkPointer(page)
    if (screen.keepScroll !== true) await scrollToTop(page)
    await waitScrollTracksHidden(page)
    return { response, isReady, prepareError }
}

export const contextOptionsFor = (screen, { width, theme, coarse = false, extraCookies = {} } = {}) => ({
    width,
    theme,
    coarse,
    locale: screen.locale ?? 'ko',
    session: screen.session === undefined ? 'user' : screen.session,
    cookies: { ...(screen.cookies ?? {}), ...extraCookies },
    storage: screen.storage ?? {},
})

export const gotoApp = async (page, path, options = {}) => {
    const response = await page.goto(`${BASE}${path}`, { waitUntil: 'domcontentloaded', timeout: options.timeout ?? 60000 })
    await waitForApp(page, options)
    return response
}

export const heightOf = async (page, selector) => page.evaluate((target) => document.querySelector(target)?.getBoundingClientRect().height ?? null, selector)

export const rectOf = async (page, selector) =>
    page.evaluate((target) => {
        const rect = document.querySelector(target)?.getBoundingClientRect()
        return rect ? { x: rect.x, y: rect.y, width: rect.width, height: rect.height, right: rect.right, bottom: rect.bottom } : null
    }, selector)

/** Bottom y of every first-row bar right under the main header (`h-sub-bar`). measure() reports the same in `lines.bars`; kept for ad-hoc scripts. */
export const topBars = async (page) =>
    page.evaluate((overlaySelector) => {
        const header = document.querySelector("header[data-sticky-chrome='header']") ?? document.querySelector('header')
        if (!header) return { headerBottom: null, bars: [] }
        const headerBottom = header.getBoundingClientRect().bottom
        const bars = [...document.querySelectorAll('.h-sub-bar')]
            .filter((element) => !element.closest(overlaySelector))
            .map((element) => ({ element, rect: element.getBoundingClientRect(), style: getComputedStyle(element) }))
            .filter(({ rect, style }) => rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && rect.top >= headerBottom - 4 && rect.top <= headerBottom + 12)
            .map(({ element, rect, style }) => ({
                label: element.getAttribute('aria-label') ?? element.closest('[aria-label]')?.getAttribute('aria-label') ?? element.className.toString().slice(0, 40),
                top: rect.top,
                bottom: rect.bottom,
                height: rect.height,
                left: rect.left,
                right: rect.right,
                borderBottom: style.borderBottomWidth,
            }))
        return { headerBottom, bars }
    }, OVERLAY_SELECTOR)

/**
 * In-page layout audit: overflow, radius (per slot policy), weight, elevation shadows, ring lines, double borders,
 * 11-4 line alignment (/storage y = header + sub bar, x = 256 rail line, rail border), scroll viewports, row heights,
 * surface brightness, unnamed controls, header and document scroll.
 */
export const measure = async (page) =>
    page.evaluate(
        ({ overlaySelector, devSelector, radiusPolicy, shadowOwnerSelector, floatingScrollSelector, maxWeight, subBarHeight }) => {
            const describe = (element) => {
                const slot = element.getAttribute('data-slot')
                const label = element.getAttribute('aria-label')
                const classes = (element.getAttribute('class') ?? '').split(/\s+/).filter(Boolean).slice(0, 6).join('.')
                const text = (element.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 24)
                return `${element.tagName.toLowerCase()}${slot ? `[slot=${slot}]` : ''}${label ? `[aria=${label}]` : ''}${classes ? `.${classes}` : ''} "${text}"`
            }
            const isOverlay = (element) => !!element.closest(overlaySelector)
            const isDev = (element) => !!element.closest(devSelector)
            const clipRect = (element) => {
                const rect = element.getBoundingClientRect()
                const box = { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom }
                let parent = element.parentElement
                while (parent) {
                    const style = getComputedStyle(parent)
                    if (style.overflowX !== 'visible' || style.overflowY !== 'visible') {
                        const parentRect = parent.getBoundingClientRect()
                        if (style.overflowX !== 'visible') {
                            box.left = Math.max(box.left, parentRect.left + parseFloat(style.borderLeftWidth))
                            box.right = Math.min(box.right, parentRect.right - parseFloat(style.borderRightWidth))
                        }
                        if (style.overflowY !== 'visible') {
                            box.top = Math.max(box.top, parentRect.top + parseFloat(style.borderTopWidth))
                            box.bottom = Math.min(box.bottom, parentRect.bottom - parseFloat(style.borderBottomWidth))
                        }
                    }
                    parent = parent.parentElement
                }
                return box
            }
            const layerOf = (element) => {
                let current = element
                while (current && current !== document.body) {
                    const position = getComputedStyle(current).position
                    if (position === 'fixed' || position === 'sticky') return current
                    current = current.parentElement
                }
                return null
            }
            const isTransparent = (color) => color === 'transparent' || /^rgba\([^,]+,[^,]+,[^,]+,\s*0\)$/.test(color) || /\/\s*0\)$/.test(color)
            const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
            const luminanceOf = (color) => {
                probe.fillStyle = '#000'
                probe.fillStyle = color
                probe.fillRect(0, 0, 1, 1)
                const [r, g, b, a] = probe.getImageData(0, 0, 1, 1).data
                return { lum: (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255, alpha: a / 255 }
            }
            const controlSlots = new Set(radiusPolicy.controlSlots)
            const thumbSlots = new Set(radiusPolicy.thumbSlots)
            const NATIVE_CONTROL = 'button,input,select,textarea,[role=checkbox],[role=switch],[role=radio],[data-sonner-toast]'
            const expectedRadiusOf = (element) => {
                const slot = element.getAttribute('data-slot') ?? ''
                if (thumbSlots.has(slot)) return { kind: 'thumb', max: radiusPolicy.thumb }
                if (radiusPolicy.barSizes.includes(element.getAttribute('data-size') ?? '') || element.getAttribute('data-variant') === radiusPolicy.barVariant)
                    return { kind: 'bar-cell', max: radiusPolicy.structure }
                if (controlSlots.has(slot) || element.matches(NATIVE_CONTROL)) return { kind: 'control', max: radiusPolicy.control }
                if (element.closest('[data-sonner-toast]') && element.matches('button,a')) return { kind: 'control', max: radiusPolicy.control }
                return { kind: 'structure', max: radiusPolicy.structure }
            }
            const SHADOW_PART = /(-?[\d.]+)px\s+(-?[\d.]+)px\s+(-?[\d.]+)px(?:\s+(-?[\d.]+)px)?/
            const shadowParts = (value) =>
                value
                    .split(/,(?![^(]*\))/)
                    .map((part) => part.trim())
                    .filter((part) => part && part !== 'none' && !/^(rgba\(0, 0, 0, 0\)|oklab\([^)]*\/ 0\)|oklch\([^)]*\/ 0\)|transparent) /.test(part))
                    .map((part) => {
                        const match = part.match(SHADOW_PART)
                        if (!match) return { part, isElevation: true, spread: 0 }
                        const [, x, y, blur, spread = '0'] = match
                        const isElevation = Number(x) !== 0 || Number(y) !== 0 || Number(blur) !== 0
                        return { part, isElevation, spread: Number(spread), inset: /inset/.test(part) }
                    })
                    .filter((item) => item.isElevation || item.spread !== 0)

            const root = document.documentElement
            const theme = root.dataset.theme ?? null
            const result = {
                url: location.pathname,
                theme: { className: root.className, dataTheme: theme, palette: root.dataset.palette ?? null, radius: root.dataset.radius ?? null, colorScheme: getComputedStyle(root).colorScheme },
                pointerCoarse: matchMedia('(pointer: coarse)').matches,
                docOverflow: root.scrollWidth - root.clientWidth,
                docScrollY: root.scrollHeight - root.clientHeight,
                docScrollHeight: root.scrollHeight,
                bodyFont: getComputedStyle(document.body).fontFamily.slice(0, 120),
                bodyFontSize: getComputedStyle(document.body).fontSize,
                bodyBackground: getComputedStyle(document.body).backgroundColor,
                header: null,
                lines: null,
                panelOverflow: [],
                scrollersX: [],
                scrollViewports: [],
                radius: [],
                weight: [],
                shadow: [],
                shadowAllowed: [],
                rings: [],
                ringThick: [],
                doubleBorders: [],
                scrollCoincidentBorders: [],
                rowHeights: [],
                innerOverflow: [],
                brightInDark: [],
                darkInLight: [],
                textClipped: [],
                unnamedControls: [],
            }

            const stickyHeader = document.querySelector("header[data-sticky-chrome='header']")
            const header = stickyHeader ?? [...document.querySelectorAll('header')].find((element) => element.getBoundingClientRect().height > 0) ?? null
            if (header) {
                const style = getComputedStyle(header)
                const rect = header.getBoundingClientRect()
                const inner = header.firstElementChild?.getBoundingClientRect()
                result.header = { marked: !!stickyHeader, height: rect.height, innerHeight: inner?.height ?? null, top: rect.top, position: style.position, borderBottom: style.borderBottomWidth }
            }

            const visibleRect = (element) => {
                if (!element) return null
                const rect = element.getBoundingClientRect()
                const style = getComputedStyle(element)
                if (rect.width === 0 || rect.height === 0 || style.display === 'none' || style.visibility === 'hidden') return null
                return { rect, style }
            }
            if (header) {
                const headerBottom = header.getBoundingClientRect().bottom
                const brand = visibleRect(header.querySelector(':scope > a'))
                const tree = visibleRect(document.querySelector('main aside[aria-label]:not([aria-labelledby])'))
                const rail = visibleRect(document.querySelector('main aside[aria-labelledby]'))
                const bars = [...document.querySelectorAll('.h-sub-bar')]
                    .filter((element) => !element.closest(overlaySelector))
                    .map((element) => ({ element, found: visibleRect(element) }))
                    .filter(({ found }) => found && found.rect.top >= headerBottom - 4 && found.rect.top <= headerBottom + 12)
                    .map(({ element, found }) => ({
                        label: (element.closest('aside,section,nav')?.getAttribute('aria-label') ?? element.closest('aside,section,nav')?.tagName.toLowerCase() ?? '?') + (element.closest('aside[aria-labelledby]') ? '(detail)' : ''),
                        top: found.rect.top,
                        bottom: found.rect.bottom,
                        height: found.rect.height,
                        borderBottom: parseFloat(found.style.borderBottomWidth),
                    }))
                result.lines = {
                    headerBottom,
                    expectedBarBottom: headerBottom + subBarHeight,
                    viewportWidth: root.clientWidth,
                    brand: brand ? { right: brand.rect.right, borderEnd: parseFloat(brand.style.borderRightWidth) } : null,
                    tree: tree ? { right: tree.rect.right, borderEnd: parseFloat(tree.style.borderRightWidth) } : null,
                    rail: rail ? { left: rail.rect.left, width: rail.rect.width, borderStart: parseFloat(rail.style.borderLeftWidth) } : null,
                    bars,
                }
            }

            const regions = [
                ['header', header],
                ['main', document.querySelector('main')],
                ...[...document.querySelectorAll('main aside, main section[aria-label], main nav')].map((element) => [`${element.tagName.toLowerCase()}:${element.getAttribute('aria-label') ?? element.className.toString().slice(0, 24)}`, element]),
            ]
            for (const [name, element] of regions) {
                if (!element) continue
                const rect = element.getBoundingClientRect()
                if (rect.width === 0) continue
                const overflow = element.scrollWidth - element.clientWidth
                const overflowX = getComputedStyle(element).overflowX
                if (overflow > 1 && (overflowX === 'auto' || overflowX === 'scroll')) result.scrollersX.push(`${name} scrollW=${element.scrollWidth} clientW=${element.clientWidth} (+${overflow}, overflow-x:${overflowX})`)
                else if (overflow > 1) result.panelOverflow.push(`${name} scrollW=${element.scrollWidth} clientW=${element.clientWidth} (+${overflow})`)
                if (rect.right > root.clientWidth + 0.5) result.panelOverflow.push(`${name} right=${rect.right.toFixed(1)} > viewport ${root.clientWidth}`)
            }

            for (const viewport of document.querySelectorAll('main [data-slot=virtual-scroll-viewport]')) {
                const own = viewport.getBoundingClientRect()
                const parent = viewport.parentElement?.getBoundingClientRect()
                if (!parent || parent.width === 0) continue
                const owner = viewport.closest('aside,section')
                result.scrollViewports.push({
                    owner: `${owner?.tagName.toLowerCase() ?? '?'}:${owner?.getAttribute('aria-label') ?? owner?.getAttribute('aria-labelledby') ?? ''}`,
                    height: Math.round(own.height),
                    parentHeight: Math.round(parent.height),
                    scrollHeight: viewport.scrollHeight,
                    isScrollable: viewport.scrollHeight - viewport.clientHeight > 1,
                })
            }

            const segments = []
            const elements = [...document.body.querySelectorAll('*')].filter((element) => !isDev(element) && !element.closest('script,style,noscript,template'))
            for (const element of elements) {
                const rect = element.getBoundingClientRect()
                if (rect.width === 0 || rect.height === 0) continue
                const style = getComputedStyle(element)
                if (style.visibility === 'hidden' || style.display === 'none' || Number(style.opacity) === 0) continue
                const overlay = isOverlay(element)

                const radii = [style.borderTopLeftRadius, style.borderTopRightRadius, style.borderBottomLeftRadius, style.borderBottomRightRadius].map(parseFloat)
                const maxRadius = Math.max(...radii)
                if (maxRadius > 0) {
                    const expected = expectedRadiusOf(element)
                    if (maxRadius > expected.max + 0.01) result.radius.push(`${expected.kind}>${expected.max}: ${describe(element)} r=${maxRadius}`)
                }
                const weight = Number(style.fontWeight)
                if (weight > maxWeight && [...element.childNodes].some((node) => node.nodeType === 3 && node.textContent.trim())) result.weight.push(`${describe(element)} w=${weight}`)
                if (style.boxShadow !== 'none') {
                    const parts = shadowParts(style.boxShadow)
                    const elevation = parts.filter((item) => item.isElevation)
                    const rings = parts.filter((item) => !item.isElevation)
                    if (elevation.length) {
                        const isAllowed = element.matches(shadowOwnerSelector) || !!element.closest(floatingScrollSelector)
                        ;(isAllowed ? result.shadowAllowed : result.shadow).push(`${describe(element)} shadow=${elevation.map((item) => item.part).join(', ').slice(0, 110)}`)
                    }
                    if (rings.length) {
                        result.rings.push(`${describe(element)} ${rings.map((item) => item.part).join(', ').slice(0, 90)}`)
                        if (rings.some((item) => Math.abs(item.spread) > 1.01)) result.ringThick.push(`${describe(element)} ${rings.map((item) => item.part).join(', ').slice(0, 90)}`)
                    }
                }

                if (!overlay && rect.width * rect.height > 4000 && !isTransparent(style.backgroundColor)) {
                    const { lum, alpha } = luminanceOf(style.backgroundColor)
                    if (alpha > 0.9 && theme === 'dark' && lum > 0.8) result.brightInDark.push(`${describe(element)} bg=${style.backgroundColor}`)
                    if (alpha > 0.9 && theme === 'light' && lum < 0.15) result.darkInLight.push(`${describe(element)} bg=${style.backgroundColor}`)
                }

                const clip = clipRect(element)
                if (clip.right - clip.left <= 0 || clip.bottom - clip.top <= 0) continue
                const sides = [
                    ['top', parseFloat(style.borderTopWidth), style.borderTopColor, style.borderTopStyle],
                    ['bottom', parseFloat(style.borderBottomWidth), style.borderBottomColor, style.borderBottomStyle],
                    ['left', parseFloat(style.borderLeftWidth), style.borderLeftColor, style.borderLeftStyle],
                    ['right', parseFloat(style.borderRightWidth), style.borderRightColor, style.borderRightStyle],
                ]
                for (const [side, width, color, lineStyle] of sides) {
                    if (!width || lineStyle === 'none' || isTransparent(color)) continue
                    let segment
                    if (side === 'top') segment = { axis: 'h', start: rect.top, end: rect.top + width, from: rect.left, to: rect.right }
                    if (side === 'bottom') segment = { axis: 'h', start: rect.bottom - width, end: rect.bottom, from: rect.left, to: rect.right }
                    if (side === 'left') segment = { axis: 'v', start: rect.left, end: rect.left + width, from: rect.top, to: rect.bottom }
                    if (side === 'right') segment = { axis: 'v', start: rect.right - width, end: rect.right, from: rect.top, to: rect.bottom }
                    if (segment.axis === 'h') {
                        if (segment.start < clip.top - 0.01 || segment.end > clip.bottom + 0.01) continue
                        segment.from = Math.max(segment.from, clip.left)
                        segment.to = Math.min(segment.to, clip.right)
                    } else {
                        if (segment.start < clip.left - 0.01 || segment.end > clip.right + 0.01) continue
                        segment.from = Math.max(segment.from, clip.top)
                        segment.to = Math.min(segment.to, clip.bottom)
                    }
                    if (segment.to - segment.from < 2) continue
                    segments.push({ ...segment, side, element, width, layer: layerOf(element) })
                }
                const background = style.backgroundColor
                if (!isTransparent(background) && element.children.length === 0 && !(element.textContent ?? '').trim()) {
                    if (rect.height <= 1.01 && rect.width > 8) segments.push({ axis: 'h', start: rect.top, end: rect.bottom, from: rect.left, to: rect.right, side: 'line', element, width: rect.height, layer: layerOf(element) })
                    if (rect.width <= 1.01 && rect.height > 8) segments.push({ axis: 'v', start: rect.left, end: rect.right, from: rect.top, to: rect.bottom, side: 'line', element, width: rect.width, layer: layerOf(element) })
                }
            }

            const scrolledMidwayAncestor = (element, axis) => {
                for (let current = element.parentElement; current && current !== document.body; current = current.parentElement) {
                    const overflow = axis === 'h' ? getComputedStyle(current).overflowY : getComputedStyle(current).overflowX
                    if (overflow !== 'auto' && overflow !== 'scroll') continue
                    const size = axis === 'h' ? [current.scrollTop, current.clientHeight, current.scrollHeight] : [current.scrollLeft, current.clientWidth, current.scrollWidth]
                    const [offset, client, total] = size
                    if (total <= client + 1) continue
                    return offset + client >= total - 1 ? null : current
                }
                return null
            }
            const seen = new Set()
            for (const axis of ['h', 'v']) {
                const list = segments.filter((segment) => segment.axis === axis).sort((a, b) => a.start - b.start)
                for (let i = 0; i < list.length; i += 1) {
                    for (let j = i + 1; j < list.length; j += 1) {
                        const a = list[i]
                        const b = list[j]
                        if (b.start - a.end > 0.6) break
                        if (a.element === b.element || a.layer !== b.layer) continue
                        const touching = Math.abs(b.start - a.end) <= 0.6 && b.start >= a.start + 0.4
                        if (!touching) continue
                        const overlap = Math.min(a.to, b.to) - Math.max(a.from, b.from)
                        if (overlap < 6) continue
                        const key = `${axis}:${Math.round(a.start)}:${describe(a.element)}|${describe(b.element)}`
                        if (seen.has(key)) continue
                        seen.add(key)
                        const line = `${axis} @${a.start.toFixed(1)}-${b.end.toFixed(1)} overlap=${overlap.toFixed(0)}px :: ${a.side} of ${describe(a.element)} || ${b.side} of ${describe(b.element)}`
                        const scrollerA = scrolledMidwayAncestor(a.element, axis)
                        const scrollerB = scrolledMidwayAncestor(b.element, axis)
                        if (scrollerA !== scrollerB) result.scrollCoincidentBorders.push(line)
                        else result.doubleBorders.push(line)
                    }
                }
            }

            const controlSelector = "button,input:not([type=hidden]):not([type=file]):not([type=checkbox]):not([type=radio]),select,a[data-slot='button'],[role=combobox]"
            const groups = new Map()
            for (const control of document.querySelectorAll(controlSelector)) {
                if (isDev(control) || control.closest('[data-slot=row-actions]')) continue
                const rect = control.getBoundingClientRect()
                if (rect.width === 0 || rect.height === 0) continue
                const style = getComputedStyle(control)
                if (style.position === 'fixed' || style.position === 'absolute' || style.visibility === 'hidden') continue
                const parent = control.parentElement
                if (!groups.has(parent)) groups.set(parent, [])
                groups.get(parent).push({ control, rect })
            }
            for (const [, group] of groups) {
                if (group.length < 2) continue
                for (let i = 0; i < group.length; i += 1) {
                    for (let j = i + 1; j < group.length; j += 1) {
                        const a = group[i]
                        const b = group[j]
                        const verticalOverlap = Math.min(a.rect.bottom, b.rect.bottom) - Math.max(a.rect.top, b.rect.top)
                        if (verticalOverlap <= 2) continue
                        if (Math.abs(a.rect.height - b.rect.height) > 0.5) result.rowHeights.push(`${describe(a.control)} h=${a.rect.height} vs ${describe(b.control)} h=${b.rect.height}`)
                    }
                }
            }

            for (const element of elements) {
                if (isOverlay(element)) continue
                const style = getComputedStyle(element)
                const rect = element.getBoundingClientRect()
                if (rect.width === 0) continue
                if (style.overflowX === 'hidden' && element.scrollWidth - element.clientWidth > 1 && !style.textOverflow.includes('ellipsis') && !element.classList.contains('sr-only'))
                    result.innerOverflow.push(`${describe(element)} scrollW=${element.scrollWidth} clientW=${element.clientWidth}`)
                if (style.textOverflow.includes('ellipsis') && element.scrollWidth - element.clientWidth > 1 && element.children.length === 0 && (element.textContent ?? '').trim().length <= 6)
                    result.textClipped.push(`${describe(element)} (very short text truncated)`)
            }

            for (const control of document.querySelectorAll('button, a[href], [role=button], [role=menuitem], [role=menuitemradio], [role=checkbox], [role=radio], [role=switch]')) {
                if (isDev(control)) continue
                const rect = control.getBoundingClientRect()
                if (rect.width === 0 || rect.height === 0 || getComputedStyle(control).visibility === 'hidden') continue
                const labelledBy = control.getAttribute('aria-labelledby')
                const labelFor = control.id ? [...document.querySelectorAll(`label[for="${CSS.escape(control.id)}"]`)].map((label) => label.textContent ?? '').join('') : ''
                const named =
                    (control.getAttribute('aria-label') ?? '').trim() ||
                    (labelledBy ? labelledBy.split(/\s+/).map((id) => document.getElementById(id)?.textContent ?? '').join('').trim() : '') ||
                    labelFor.trim() ||
                    (control.closest('label')?.textContent ?? '').trim() ||
                    (control.getAttribute('title') ?? '').trim() ||
                    (control.textContent ?? '').trim() ||
                    [...control.querySelectorAll('img[alt]')].map((image) => image.alt).join('').trim()
                if (!named) result.unnamedControls.push(`${control.tagName.toLowerCase()}@${Math.round(rect.left + rect.width / 2)},${Math.round(rect.top + rect.height / 2)} ${describe(control).slice(0, 80)}`)
            }

            for (const key of ['panelOverflow', 'scrollersX', 'radius', 'weight', 'shadow', 'shadowAllowed', 'rings', 'ringThick', 'doubleBorders', 'scrollCoincidentBorders', 'rowHeights', 'innerOverflow', 'brightInDark', 'darkInLight', 'textClipped', 'unnamedControls']) {
                result[key] = [...new Set(result[key])].slice(0, 30)
            }
            return result
        },
        {
            overlaySelector: OVERLAY_SELECTOR,
            devSelector: DEV_CHROME_SELECTOR,
            radiusPolicy: RADIUS_POLICY,
            shadowOwnerSelector: SHADOW_OWNER_SELECTOR,
            floatingScrollSelector: FLOATING_SCROLL_BUTTON_SELECTOR,
            maxWeight: MAX_FONT_WEIGHT,
            subBarHeight: SUB_BAR_HEIGHT,
        },
    )

/**
 * Coarse-pointer touch audit (Sharpening RULES 108-112 / showcase touch-viewport.e2e.ts, without scrolling the page):
 * every visible button of 28px or less (checkbox / radio / switch excluded) must be hit at its center and reach 44px hit runs
 * horizontally and vertically (elementFromPoint, so the `::after` expansion counts), and centers of two such buttons must be
 * at least 44px apart on the larger axis. Buttons whose center is outside the viewport are skipped.
 */
export const touchTargets = async (page, { maxControl = SMALL_CONTROL_MAX, min = TOUCH_MIN, scanLimit = 40 } = {}) =>
    page.evaluate(
        ({ maxControl, min, scanLimit, devSelector }) => {
            const viewportWidth = document.documentElement.clientWidth
            const viewportHeight = window.innerHeight
            const controls = [...document.querySelectorAll('button:not([role=checkbox]):not([role=radio]):not([role=switch]), a[data-slot=button], [role=menuitem]')]
                .filter((element) => !element.closest(devSelector))
                .map((element) => ({ element, rect: element.getBoundingClientRect(), style: getComputedStyle(element) }))
                .filter(({ rect, style }) => rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.pointerEvents !== 'none')
                .filter(({ rect }) => rect.width <= maxControl && rect.height <= maxControl)
                .filter(({ rect }) => {
                    const cx = rect.left + rect.width / 2
                    const cy = rect.top + rect.height / 2
                    return cx >= 0 && cx < viewportWidth && cy >= 0 && cy < viewportHeight
                })
            const nameOf = (element) => {
                const label = (element.getAttribute('aria-label') ?? element.getAttribute('title') ?? element.textContent ?? '').trim().slice(0, 30)
                if (label) return label
                const rect = element.getBoundingClientRect()
                return `(unnamed ${element.tagName.toLowerCase()}@${Math.round(rect.left + rect.width / 2)},${Math.round(rect.top + rect.height / 2)})`
            }
            const small = controls.map(({ element, rect }) => {
                const after = getComputedStyle(element, '::after')
                const hasExpansion = after.content !== 'none' && after.position === 'absolute'
                const centerX = Math.floor(rect.left + rect.width / 2) + 0.5
                const centerY = Math.floor(rect.top + rect.height / 2) + 0.5
                const isHit = (x, y) => {
                    if (x < 0 || y < 0 || x >= viewportWidth || y >= viewportHeight) return false
                    const hit = document.elementFromPoint(x, y)
                    return hit !== null && element.contains(hit)
                }
                const run = (stepX, stepY) => {
                    for (let distance = 1; distance <= scanLimit; distance += 1) if (!isHit(centerX + stepX * distance, centerY + stepY * distance)) return distance - 1
                    return scanLimit
                }
                return {
                    name: nameOf(element),
                    size: `${rect.width.toFixed(0)}x${rect.height.toFixed(0)}`,
                    centerX,
                    centerY,
                    isCenterHit: isHit(centerX, centerY),
                    afterSize: hasExpansion ? `${parseFloat(after.width).toFixed(0)}x${parseFloat(after.height).toFixed(0)}` : 'none',
                    hitWidth: run(-1, 0) + 1 + run(1, 0),
                    hitHeight: run(0, -1) + 1 + run(0, 1),
                }
            })
            const tooSmall = small.filter((item) => !item.isCenterHit || item.hitWidth < min || item.hitHeight < min)
            const crowded = []
            for (let i = 0; i < small.length; i += 1)
                for (let j = i + 1; j < small.length; j += 1) {
                    const distance = Math.max(Math.abs(small[i].centerX - small[j].centerX), Math.abs(small[i].centerY - small[j].centerY))
                    if (distance < min) crowded.push(`${small[i].name}|${small[j].name} d=${distance.toFixed(0)}`)
                }
            return {
                pointerCoarse: matchMedia('(pointer: coarse)').matches,
                checked: small.length,
                tooSmall: tooSmall.map((item) => `${item.name} ${item.size} hit=${item.hitWidth}x${item.hitHeight} after=${item.afterSize}${item.isCenterHit ? '' : ' center-miss'}`).slice(0, 30),
                crowded: crowded.slice(0, 30),
            }
        },
        { maxControl, min, scanLimit, devSelector: DEV_CHROME_SELECTOR },
    )

/** Line printer for PASS / FAIL / INFO results. */
export const createRecorder = () => {
    const results = []
    const record = (id, check, pass, detail = '') => {
        const status = pass === true ? 'PASS' : pass === false ? 'FAIL' : 'INFO'
        results.push({ id, check, status, detail })
        return status
    }
    return { results, record }
}

/** Calls the mock API directly as the logged-in user of a context's scope (seed extra data before a screen loads). */
export const mockApi = async (context, path, { method = 'GET', body } = {}) => {
    const response = await fetch(`${MOCK}${path}`, {
        method,
        headers: { cookie: `mock_session=user; mock_scope=${context.qa.scope}`, 'content-type': 'application/json' },
        ...(body ? { body: JSON.stringify(body) } : {}),
    })
    const json = await response.json()
    if (!json.success) throw new Error(`mockApi ${method} ${path}: ${JSON.stringify(json.error ?? json)}`)
    return json.data
}

export const mockRequests = async (query = '') => {
    const response = await fetch(`${MOCK}/__mock/requests${query ? `?${query}` : ''}`)
    return response.json()
}
