import { randomUUID } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const { chromium } = createRequire(new URL('../../local-hub/package.json', import.meta.url))('playwright-core')

export const BASE = process.env.QA_BASE ?? 'http://mail.localhost:3000'
export const MOCK = process.env.QA_MOCK ?? 'http://mail.localhost:3968'
export const OUTPUT = process.env.QA_OUT ?? join(tmpdir(), 'mail-visual-qa')
export const SHOTS = `${join(OUTPUT, 'shots')}/`
const APP_HOST = new URL(BASE).hostname
const LOOPBACK_HOSTS = ['localhost', '127.0.0.1', '[::1]']
const isLocalHost = (hostname) => LOOPBACK_HOSTS.includes(hostname) || hostname.endsWith('.localhost')
export const SESSION_COOKIE_NAME = 'better-auth.session_token'
mkdirSync(SHOTS, { recursive: true })

export const VIEWPORTS = {
    380: { width: 380, height: 800 },
    768: { width: 768, height: 1024 },
    1024: { width: 1024, height: 768 },
    1280: { width: 1280, height: 800 },
    1920: { width: 1920, height: 1080 },
}
export const WIDTHS = Object.keys(VIEWPORTS).map(Number)
export const THEMES = ['dark', 'light']
export const DESKTOP_MIN_WIDTH = 1024
export const isDesktop = (width) => width >= DESKTOP_MIN_WIDTH
export const expectedHeaderHeight = (width) => (width < 768 ? 40 : 44)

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
    '[data-slot=popover-content]',
    '[data-slot=dropdown-menu-content]',
    '[data-slot=context-menu-content]',
].join(',')
export const DEV_CHROME_SELECTOR = 'nextjs-portal,.tsqd-parent-container,[data-nextjs-toast],[data-next-badge-root]'

const HIDE_DEV_CHROME_CSS = `${DEV_CHROME_SELECTOR}{display:none!important}`

export const launch = async () => chromium.launch({ headless: true })

/**
 * Opens an isolated browser context for the mail app.
 * - Every request whose host is not this machine is aborted and recorded in context.qa.blocked.
 * - The session cookie (SESSION_COOKIE_NAME) and mock_scope are set (scope isolates mock write state per context).
 * - theme is written to next-themes' localStorage key before any page script runs.
 */
export const openContext = async (
    browser,
    {
        width = 1280,
        height,
        theme = 'dark',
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
        colorScheme: theme === 'light' ? 'light' : 'dark',
        hasTouch: coarse,
        deviceScaleFactor,
        locale: locale === 'en' ? 'en-US' : 'ko-KR',
        timezoneId: 'Asia/Seoul',
        serviceWorkers: 'block',
        ...(reducedMotion ? { reducedMotion } : {}),
    })
    context.qa = { scope, blocked: [], apiRequests: [], theme, width, locale }
    const cookieEntries = Object.entries({ ...(session ? { [SESSION_COOKIE_NAME]: session } : {}), mock_scope: scope, ...cookies }).filter(
        ([, value]) => value !== undefined && value !== null,
    )
    await context.addCookies(cookieEntries.map(([name, value]) => ({ name, value: String(value), domain: APP_HOST, path: '/' })))
    await context.addInitScript(
        ({ themeValue, entries, css }) => {
            if (window !== window.top) return
            try {
                if (themeValue) window.localStorage.setItem('theme', themeValue)
                for (const [key, value] of entries) window.localStorage.setItem(key, value)
            } catch {}
            if (css) {
                const inject = () => {
                    if (document.getElementById('qa-hide-dev-chrome')) return
                    const style = document.createElement('style')
                    style.id = 'qa-hide-dev-chrome'
                    style.textContent = css
                    document.documentElement.appendChild(style)
                }
                if (document.documentElement) inject()
                document.addEventListener('DOMContentLoaded', inject)
            }
        },
        { themeValue: theme, entries: Object.entries(storage), css: hideDevChrome ? HIDE_DEV_CHROME_CSS : '' },
    )
    await context.route('**/*', async (route) => {
        const request = route.request()
        const url = new URL(request.url())
        if (url.protocol === 'data:' || url.protocol === 'blob:') return route.continue()
        if (isLocalHost(url.hostname)) {
            if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/__mock/'))
                context.qa.apiRequests.push({ method: request.method(), host: url.host, path: url.pathname })
            return route.continue()
        }
        context.qa.blocked.push({ host: url.host, path: url.pathname.slice(0, 80), type: request.resourceType() })
        return route.abort('blockedbyclient')
    })
    return context
}

const IGNORED_CONSOLE = [
    /net::ERR_BLOCKED_BY_CLIENT/,
    /net::ERR_FAILED/,
    /Download the React DevTools/,
    /\[HMR\]/,
    /\[Fast Refresh\]/,
    /Service Worker registration blocked by Playwright/,
]

/** Collects console errors/warnings and page errors. allowStatus: HTTP statuses expected by the screen (e.g. [500]). */
export const attachConsole = (page, { allowStatus = [] } = {}) => {
    const messages = []
    page.on('console', (message) => {
        const type = message.type()
        if (type !== 'error' && type !== 'warning') return
        const text = message.text()
        if (IGNORED_CONSOLE.some((pattern) => pattern.test(text))) return
        if (allowStatus.some((status) => text.includes(`status of ${status}`))) return
        messages.push({ type, text: text.slice(0, 500), location: message.location()?.url?.slice(0, 120) ?? '' })
    })
    page.on('pageerror', (error) => messages.push({ type: 'pageerror', text: String(error).slice(0, 500), location: '' }))
    return messages
}
export const consoleErrors = (messages) => messages.filter((message) => message.type !== 'warning')

export const settle = async (page, extra = 300, networkTimeout = 8000) => {
    await page.waitForLoadState('networkidle', { timeout: networkTimeout }).catch(() => {})
    await page.waitForTimeout(extra)
}

/** Waits until next-themes applied the theme and the app hydrated (theme cycle button / login button enabled). */
export const waitForApp = async (page, { ready, timeout = 30000, extra = 400, networkTimeout = 8000 } = {}) => {
    await page.waitForLoadState('domcontentloaded')
    await page.waitForFunction(() => !!document.documentElement.dataset.theme, null, { timeout }).catch(() => {})
    await page
        .waitForFunction(
            () => {
                const marker = document.querySelector('header button[aria-label*="테마"], header button[aria-label*="theme" i], main button')
                return !marker || !marker.hasAttribute('disabled') || document.querySelector('main section')
            },
            null,
            { timeout },
        )
        .catch(() => {})
    const isReady = ready
        ? await page
              .waitForSelector(ready, { state: 'visible', timeout })
              .then(() => true)
              .catch(() => false)
        : true
    await settle(page, extra, networkTimeout)
    return isReady
}

/** Opens a catalog screen (see screens.mjs) in a fresh page: navigates, waits, runs prepare. Returns { response, isReady, prepareError }. */
export const openScreen = async (page, screen) => {
    const response = await page.goto(`${BASE}${screen.path}`, { waitUntil: 'domcontentloaded', timeout: 90000 })
    const isReady = await waitForApp(page, {
        ready: screen.ready,
        timeout: screen.readyTimeout ?? 30000,
        extra: screen.settleMs ?? 400,
        networkTimeout: screen.networkTimeout ?? 8000,
    })
    let prepareError = null
    if (screen.prepare) {
        try {
            await screen.prepare(page)
            await settle(page, 200, screen.networkTimeout ?? 5000)
        } catch (error) {
            prepareError = String(error).split('\n')[0].slice(0, 300)
        }
    }
    return { response, isReady, prepareError }
}

export const contextOptionsFor = (screen, { width, theme, coarse = false, extraCookies = {} } = {}) => ({
    width,
    theme,
    coarse,
    session: screen.session === undefined ? 'user' : screen.session,
    cookies: { ...(screen.cookies ?? {}), ...extraCookies },
    storage: screen.storage ?? {},
})

export const gotoApp = async (page, path, options = {}) => {
    const response = await page.goto(`${BASE}${path}`, { waitUntil: 'domcontentloaded', timeout: options.timeout ?? 60000 })
    await waitForApp(page, options)
    return response
}

export const heightOf = async (page, selector) =>
    page.evaluate((target) => document.querySelector(target)?.getBoundingClientRect().height ?? null, selector)

export const rectOf = async (page, selector) =>
    page.evaluate((target) => {
        const rect = document.querySelector(target)?.getBoundingClientRect()
        return rect ? { x: rect.x, y: rect.y, width: rect.width, height: rect.height, right: rect.right, bottom: rect.bottom } : null
    }, selector)

/** Bottom y of every top-row bar (sidebar head, list / search / selection sub bar, detail sub bar, AI head). */
export const topBars = async (page) =>
    page.evaluate((overlaySelector) => {
        const header = document.querySelector("header[data-sticky-chrome='header']")
        if (!header) return { headerBottom: null, bars: [] }
        const headerBottom = header.getBoundingClientRect().bottom
        const labelOf = (element) => {
            if (element.matches('[data-slot=sidebar-header]')) return 'sidebar-head'
            if (element.closest('aside[aria-label]') && !element.closest('[data-slot=sidebar]')) return 'ai-head'
            if (element.closest('section[aria-label="메일 상세"], section[aria-label="Mail detail"]')) return 'detail-bar'
            if (element.closest('main')) return 'list-bar'
            return element.className.toString().slice(0, 40)
        }
        const bars = [...document.querySelectorAll('.h-sub-bar, [data-slot=sidebar-header]')]
            .filter((element) => !element.closest(overlaySelector))
            .map((element) => ({ element, rect: element.getBoundingClientRect(), style: getComputedStyle(element) }))
            .filter(
                ({ rect, style }) =>
                    rect.width > 0 &&
                    rect.height > 0 &&
                    style.visibility !== 'hidden' &&
                    rect.top >= headerBottom - 4 &&
                    rect.top <= headerBottom + 12,
            )
            .map(({ element, rect, style }) => ({
                label: labelOf(element),
                top: rect.top,
                bottom: rect.bottom,
                height: rect.height,
                left: rect.left,
                right: rect.right,
                borderBottom: style.borderBottomWidth,
            }))
        return { headerBottom, bars }
    }, OVERLAY_SELECTOR)

/** Right edge of the header account-switcher cell vs right edge of the sidebar. */
export const switcherEdges = async (page) =>
    page.evaluate(() => {
        const header = document.querySelector("header[data-sticky-chrome='header']")
        const inner = header?.firstElementChild
        const sidebar = document.querySelector('aside[data-slot=sidebar]')
        if (!inner || !sidebar) return null
        const cell = [...inner.children].find((child) => {
            const rect = child.getBoundingClientRect()
            return rect.width > 0 && getComputedStyle(child).display !== 'none'
        })
        const sidebarRect = sidebar.getBoundingClientRect()
        if (!cell || sidebarRect.width === 0) return null
        const cellRect = cell.getBoundingClientRect()
        return {
            cellRight: cellRect.right,
            cellWidth: cellRect.width,
            sidebarRight: sidebarRect.right,
            sidebarWidth: sidebarRect.width,
            cellLabel: cell.querySelector('[aria-label]')?.getAttribute('aria-label') ?? cell.className.toString().slice(0, 40),
        }
    })

/** Focus an element (after a Tab press so :focus-visible applies) and count visible focus lines (outline, ring box-shadow, ring-colored border). */
export const focusLines = async (page, selector, index = 0) => {
    await page.keyboard.press('Tab').catch(() => {})
    const found = await page.evaluate(
        ([target, nth]) => {
            const element = document.querySelectorAll(target)[nth]
            if (!element) return false
            element.focus()
            return true
        },
        [selector, index],
    )
    if (!found) return null
    await page.waitForTimeout(220)
    return page.evaluate(
        ([target, nth]) => {
            const element = document.querySelectorAll(target)[nth]
            const style = getComputedStyle(element)
            const probe = document.createElement('span')
            probe.style.color = 'var(--sp-ring)'
            document.body.appendChild(probe)
            const ring = getComputedStyle(probe).color
            probe.remove()
            const outline =
                style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0
                    ? `${style.outlineWidth} ${style.outlineStyle} offset ${style.outlineOffset}`
                    : null
            const shadow = style.boxShadow
                .replace(/rgba\(0, 0, 0, 0\) 0px 0px 0px 0px(, )?/g, '')
                .replace(/oklab\([^)]*\/ 0\) 0px 0px 0px 0px(, )?/g, '')
                .trim()
            const ringShadow = shadow && shadow !== 'none' ? shadow.slice(0, 80) : null
            const borderWidths = [style.borderTopWidth, style.borderRightWidth, style.borderBottomWidth, style.borderLeftWidth].map(parseFloat)
            const borderRing =
                borderWidths.some((width) => width > 0) && [style.borderTopColor, style.borderBottomColor].includes(ring) ? 'border-ring' : null
            return {
                focused: document.activeElement === element,
                visible: element.matches(':focus-visible'),
                outline,
                ringShadow,
                borderRing,
                lines: [outline, ringShadow, borderRing].filter(Boolean).length,
                label: element.getAttribute('aria-label') ?? (element.textContent ?? '').trim().slice(0, 30),
            }
        },
        [selector, index],
    )
}

/** Tabs through the page and returns focus-line info for the first `count` focus stops. */
export const focusWalk = async (page, count = 12) => {
    const stops = []
    await page.evaluate(() => {
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
        window.getSelection()?.removeAllRanges()
    })
    for (let step = 0; step < count; step += 1) {
        await page.keyboard.press('Tab')
        await page.waitForTimeout(120)
        const info = await page.evaluate(() => {
            const element = document.activeElement
            if (!element || element === document.body) return null
            const style = getComputedStyle(element)
            const outline = style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0
            const shadow = style.boxShadow !== 'none' && !/^(rgba\(0, 0, 0, 0\)|oklab\([^)]*\/ 0\)) 0px 0px 0px 0px$/.test(style.boxShadow)
            const tag = element.tagName.toLowerCase()
            return {
                tag,
                label: (element.getAttribute('aria-label') ?? element.textContent ?? '').trim().slice(0, 30),
                lines: [outline, shadow].filter(Boolean).length,
                visible: element.matches(':focus-visible'),
            }
        })
        if (info) stops.push(info)
    }
    return stops
}

/** In-page layout audit: overflow, radius, weight, shadow, double borders, row heights, bright surfaces. */
export const measure = async (page) =>
    page.evaluate(
        ({ overlaySelector, devSelector }) => {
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

            const root = document.documentElement
            const theme = root.dataset.theme
            const result = {
                theme: { className: root.className, dataTheme: theme, palette: root.dataset.palette, radius: root.dataset.radius },
                docOverflow: root.scrollWidth - root.clientWidth,
                docScrollHeight: root.scrollHeight,
                header: null,
                panelOverflow: [],
                radius: [],
                overlayRadius: [],
                weight: [],
                shadow: [],
                doubleBorders: [],
                rowHeights: [],
                innerOverflow: [],
                brightInDark: [],
                darkInLight: [],
                textClipped: [],
            }

            const header = document.querySelector("header[data-sticky-chrome='header']")
            if (header) {
                const style = getComputedStyle(header)
                const rect = header.getBoundingClientRect()
                const inner = header.firstElementChild?.getBoundingClientRect()
                result.header = {
                    height: rect.height,
                    innerHeight: inner?.height ?? null,
                    top: rect.top,
                    position: style.position,
                    borderBottom: style.borderBottomWidth,
                }
            }

            const regions = [
                ['header', header],
                ['sidebar', document.querySelector('aside[data-slot=sidebar]')],
                ['main', document.querySelector('main')],
                ...[...document.querySelectorAll('main section[aria-label]')].map((element) => [
                    `section:${element.getAttribute('aria-label')}`,
                    element,
                ]),
                ...[...document.querySelectorAll('aside[aria-label]:not([data-slot=sidebar])')].map((element) => [
                    `aside:${element.getAttribute('aria-label')}`,
                    element,
                ]),
            ]
            for (const [name, element] of regions) {
                if (!element) continue
                const rect = element.getBoundingClientRect()
                if (rect.width === 0) continue
                const overflow = element.scrollWidth - element.clientWidth
                if (overflow > 1) result.panelOverflow.push(`${name} scrollW=${element.scrollWidth} clientW=${element.clientWidth} (+${overflow})`)
                if (rect.right > root.clientWidth + 0.5)
                    result.panelOverflow.push(`${name} right=${rect.right.toFixed(1)} > viewport ${root.clientWidth}`)
            }

            const segments = []
            const elements = [...document.body.querySelectorAll('*')].filter(
                (element) => !isDev(element) && !element.closest('script,style,noscript,template'),
            )
            for (const element of elements) {
                const rect = element.getBoundingClientRect()
                if (rect.width === 0 || rect.height === 0) continue
                const style = getComputedStyle(element)
                if (style.visibility === 'hidden' || style.display === 'none' || Number(style.opacity) === 0) continue
                const overlay = isOverlay(element)

                const radii = [
                    style.borderTopLeftRadius,
                    style.borderTopRightRadius,
                    style.borderBottomLeftRadius,
                    style.borderBottomRightRadius,
                ].map(parseFloat)
                if (Math.max(...radii) > 2) (overlay ? result.overlayRadius : result.radius).push(`${describe(element)} r=${Math.max(...radii)}`)
                const weight = Number(style.fontWeight)
                if (weight >= 700 && [...element.childNodes].some((node) => node.nodeType === 3 && node.textContent.trim()))
                    result.weight.push(`${describe(element)} w=${weight}`)
                const visibleShadow = style.boxShadow
                    .split(/,(?![^(]*\))/)
                    .map((part) => part.trim())
                    .filter(
                        (part) =>
                            part &&
                            part !== 'none' &&
                            !/^(rgba\(0, 0, 0, 0\)|oklab\([^)]*\/ 0\)|transparent) /.test(part) &&
                            !/ 0px 0px 0px 0px$/.test(part),
                    )
                if (style.boxShadow !== 'none' && visibleShadow.length > 0 && !overlay)
                    result.shadow.push(`${describe(element)} shadow=${style.boxShadow.slice(0, 90)}`)

                if (!overlay && rect.width * rect.height > 4000 && !isTransparent(style.backgroundColor)) {
                    const { lum, alpha } = luminanceOf(style.backgroundColor)
                    if (alpha > 0.9 && theme === 'dark' && lum > 0.8) result.brightInDark.push(`${describe(element)} bg=${style.backgroundColor}`)
                    if (alpha > 0.9 && theme === 'light' && lum < 0.15) result.darkInLight.push(`${describe(element)} bg=${style.backgroundColor}`)
                }

                if (overlay) continue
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
                    if (rect.height <= 1.01 && rect.width > 8)
                        segments.push({
                            axis: 'h',
                            start: rect.top,
                            end: rect.bottom,
                            from: rect.left,
                            to: rect.right,
                            side: 'line',
                            element,
                            width: rect.height,
                            layer: layerOf(element),
                        })
                    if (rect.width <= 1.01 && rect.height > 8)
                        segments.push({
                            axis: 'v',
                            start: rect.left,
                            end: rect.right,
                            from: rect.top,
                            to: rect.bottom,
                            side: 'line',
                            element,
                            width: rect.width,
                            layer: layerOf(element),
                        })
                }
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
                        result.doubleBorders.push(
                            `${axis} @${a.start.toFixed(1)}-${b.end.toFixed(1)} overlap=${overlap.toFixed(0)}px :: ${a.side} of ${describe(a.element)} || ${b.side} of ${describe(b.element)}`,
                        )
                    }
                }
            }

            const controlSelector =
                "button,input:not([type=hidden]):not([type=file]):not([type=checkbox]):not([type=radio]),select,a[data-slot='button'],[role=combobox]"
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
                        if (Math.abs(a.rect.height - b.rect.height) > 0.5)
                            result.rowHeights.push(`${describe(a.control)} h=${a.rect.height} vs ${describe(b.control)} h=${b.rect.height}`)
                    }
                }
            }

            for (const element of elements) {
                if (isOverlay(element)) continue
                const style = getComputedStyle(element)
                const rect = element.getBoundingClientRect()
                if (rect.width === 0) continue
                if (
                    style.overflowX === 'hidden' &&
                    element.scrollWidth - element.clientWidth > 1 &&
                    !style.textOverflow.includes('ellipsis') &&
                    !element.classList.contains('sr-only')
                )
                    result.innerOverflow.push(`${describe(element)} scrollW=${element.scrollWidth} clientW=${element.clientWidth}`)
                if (
                    style.textOverflow.includes('ellipsis') &&
                    element.scrollWidth - element.clientWidth > 1 &&
                    element.children.length === 0 &&
                    (element.textContent ?? '').trim().length <= 6
                )
                    result.textClipped.push(`${describe(element)} (very short text truncated)`)
            }

            for (const key of [
                'panelOverflow',
                'radius',
                'overlayRadius',
                'weight',
                'shadow',
                'doubleBorders',
                'rowHeights',
                'innerOverflow',
                'brightInDark',
                'darkInLight',
                'textClipped',
            ]) {
                result[key] = [...new Set(result[key])].slice(0, 30)
            }
            return result
        },
        { overlaySelector: OVERLAY_SELECTOR, devSelector: DEV_CHROME_SELECTOR },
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

export const mockRequests = async (query = '') => {
    const response = await fetch(`${MOCK}/__mock/requests${query ? `?${query}` : ''}`)
    return response.json()
}
