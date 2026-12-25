import { mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'

const APP_PORT = process.env.APP_PORT ?? 3987
const OUT_DIR = process.env.QA_OUT ?? resolve(process.env.QA_RUN_DIR ?? resolve(tmpdir(), 'gumyo-visual-qa'), 'results')
const COOKIE_PREFIX = 'better-auth.'
const DEFAULT_HEIGHT = 800
const HTTP_ERROR = 400
const MIN_LINE_LENGTH = 16

export const MOCK = `http://localhost:${process.env.MOCK_PORT ?? 3988}`
export const THEMES = ['dark', 'light']

export const getOrigin = (site) => `http://${site.id}.localhost:${APP_PORT}`

/** Returns the path of a result file. Results stay outside the repository. */
export const getOutputPath = (site, name) => {
    const directory = resolve(OUT_DIR, site.id)
    mkdirSync(directory, { recursive: true })
    return resolve(directory, name)
}

/**
 * Splits command line arguments. A name in `lists` may come several times, and a name in `switches` takes no value.
 */
export const parseArguments = (args, { switches = [], lists = [] } = {}) => {
    const positional = []
    const flags = Object.fromEntries(lists.map((name) => [name, []]))
    const rest = [...args]
    while (rest.length > 0) {
        const argument = rest.shift()
        const name = argument.startsWith('--') ? argument.slice(2) : null
        if (name === null) positional.push(argument)
        else if (switches.includes(name)) flags[name] = true
        else if (lists.includes(name)) flags[name].push(rest.shift())
        else flags[name] = rest.shift()
    }
    return { positional, flags }
}

export const toPairs = (items) => Object.fromEntries(items.map((item) => [item.slice(0, item.indexOf('=')), item.slice(item.indexOf('=') + 1)]))

export const OVERLAY_SELECTOR = [
    '[data-radix-popper-content-wrapper]',
    '[role=dialog]',
    '[role=alertdialog]',
    '[role=tooltip]',
    '[role=menu]',
    '[role=listbox]',
    '[data-sonner-toaster]',
    '[data-slot$=-overlay]',
].join(',')
const DEV_CHROME_SELECTOR = 'nextjs-portal,.tsqd-parent-container,[data-nextjs-toast],[data-next-badge-root]'
const HIDE_DEV_CHROME_CSS = `${DEV_CHROME_SELECTOR}{display:none!important}`

const isLocalHost = (hostname) => /^(?:(?:.+\.)?localhost|127\.0\.0\.1|\[::1\])$/.test(hostname)

/**
 * Opens an isolated browser context for one site.
 * - Requests to other hosts than `localhost` are aborted and recorded in `context.qa.blocked`.
 * - `cookies` are the switches of the mock hub. The scope keeps the changes of one context away from the others.
 * - `locale` is the language of the browser. `siteCookies` replaces the cookies of the site itself, such as its language.
 * - The theme is stored before any script of the page runs.
 * - `context.qa` collects failed requests and answers of 400 and above. Statuses in `allowStatus` and console messages in `expectedErrors` are not reported.
 */
export const openContext = async (
    browser,
    site,
    {
        width = 1280,
        height,
        theme = site.defaultTheme,
        coarse = false,
        cookies = {},
        isSignedIn = true,
        storage = {},
        allowStatus = [],
        expectedErrors = [],
        deviceScaleFactor = 1,
        locale = site.locale,
        siteCookies = site.cookies ?? {},
    } = {},
) => {
    const viewport = { ...(site.viewports[width] ?? { width, height: DEFAULT_HEIGHT }), ...(height ? { height } : {}) }
    const context = await browser.newContext({
        baseURL: getOrigin(site),
        viewport,
        colorScheme: theme,
        hasTouch: coarse,
        isMobile: coarse,
        deviceScaleFactor,
        locale,
        timezoneId: 'Asia/Seoul',
        serviceWorkers: 'block',
        acceptDownloads: true,
    })
    const scope = crypto.randomUUID()
    context.qa = { site, scope, blocked: [], failedRequests: [], badResponses: [], allowStatus, expectedErrors }

    const switches = { ...(isSignedIn ? { session_token: 'user' } : {}), mock_scope: scope, ...cookies }
    const domain = `.${site.id}.localhost`
    await context.addCookies([
        ...Object.entries(switches).map(([name, value]) => ({ name: `${COOKIE_PREFIX}${name}`, value: String(value), domain, path: '/' })),
        ...Object.entries(siteCookies).map(([name, value]) => ({ name, value, domain, path: '/' })),
    ])
    await context.addInitScript(
        ({ entries, css }) => {
            if (window !== window.top || !window.location.hostname) return
            entries.filter(([key]) => localStorage.getItem(key) === null).forEach(([key, value]) => localStorage.setItem(key, value))
            const styles = new CSSStyleSheet()
            styles.replaceSync(css)
            document.adoptedStyleSheets = [...document.adoptedStyleSheets, styles]
        },
        { entries: Object.entries({ theme, ...storage }), css: HIDE_DEV_CHROME_CSS },
    )
    await context.route(
        (url) => /^https?:$/.test(url.protocol) && !isLocalHost(url.hostname),
        async (route) => {
            const { host, pathname } = new URL(route.request().url())
            context.qa.blocked.push({ host, path: pathname, type: route.request().resourceType() })
            await route.abort('blockedbyclient')
        },
    )
    context.on('requestfailed', (request) => {
        const reason = request.failure()?.errorText ?? ''
        if (!/ERR_ABORTED|BLOCKED_BY_CLIENT/.test(reason)) context.qa.failedRequests.push(`${reason} ${request.method()} ${request.url()}`)
    })
    context.on('response', (response) => {
        const status = response.status()
        if (status >= HTTP_ERROR && !allowStatus.includes(status))
            context.qa.badResponses.push(`${status} ${response.request().method()} ${response.url()}`)
    })
    return context
}

/** Turns switches of the mock hub on after the page has opened. */
export const setSwitches = async (context, switches) => {
    const domain = `.${context.qa.site.id}.localhost`
    await context.addCookies(
        Object.entries(switches).map(([name, value]) => ({ name: `${COOKIE_PREFIX}${name}`, value: String(value), domain, path: '/' })),
    )
}

/** Removes switches of the mock hub, so that the next requests are answered normally. */
export const clearSwitches = async (context, names) => {
    await Promise.all(names.map((name) => context.clearCookies({ name: `${COOKIE_PREFIX}${name}` })))
}

const IGNORED_CONSOLE = [
    /net::ERR_BLOCKED_BY_CLIENT/,
    /Download the React DevTools/,
    /\[HMR\]/,
    /\[Fast Refresh\]/,
    /Service Worker registration blocked by Playwright/,
    /is rendering with server caches disabled/,
]
const HYDRATION_PATTERN = /hydrat|did not match|server rendered HTML/i
const RADIX_PATTERN = /DialogContent|DialogTitle|aria-describedby/i

/** Collects errors, warnings and uncaught exceptions of a page. */
export const watchConsole = (page) => {
    const { allowStatus, expectedErrors } = page.context().qa
    const messages = []
    page.on('console', (message) => {
        const [type, text] = [message.type(), message.text()]
        const isExpected = [...IGNORED_CONSOLE, ...expectedErrors, ...allowStatus.map((status) => new RegExp(`status of ${status}`))].some(
            (pattern) => pattern.test(text),
        )
        if (['error', 'warning'].includes(type) && !isExpected) messages.push({ type, text: text.slice(0, 500) })
    })
    page.on('pageerror', (error) => messages.push({ type: 'pageerror', text: String(error).slice(0, 500) }))
    return messages
}

/** Lists everything that must be empty on a healthy page. */
export const listProblems = (context, messages) => {
    const isProblem = ({ type, text }) => type !== 'warning' || HYDRATION_PATTERN.test(text) || RADIX_PATTERN.test(text)
    return [...new Set([...messages.filter(isProblem).map(({ text }) => text), ...context.qa.failedRequests, ...context.qa.badResponses])]
}

export const settle = async (page, extra = 300, networkTimeout = 8000) => {
    await page.waitForLoadState('networkidle', { timeout: networkTimeout }).catch(() => undefined)
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(extra)
}

const isVisible = (page, selector, timeout) =>
    page
        .locator(`${selector} >> visible=true`)
        .first()
        .waitFor({ timeout })
        .then(() => true)
        .catch(() => false)

/**
 * Opens a screen of the site and waits until `ready` is visible and the network is quiet. `ready` is a selector or a function that
 * gets the page and the timeout and tells whether the screen is there. `setup` is run before the page opens, and `prepare` last.
 */
export const openScreen = async (
    page,
    { path, ready = 'main', timeout = 60_000, waitUntil = 'domcontentloaded', networkTimeout, setup, prepare },
) => {
    const context = page.context()
    await setup?.(context)
    const response = await page.goto(path, { waitUntil, timeout })
    const isReady = typeof ready === 'function' ? await ready(page, timeout) : await isVisible(page, ready, timeout)
    await settle(page, undefined, networkTimeout)
    const prepareError = await prepare?.(page, context).then(
        () => null,
        (error) => String(error).split('\n')[0],
    )
    return { status: response?.status() ?? null, isReady, prepareError: prepareError ?? null }
}

export const setTheme = async (page, theme) => {
    await page.evaluate((next) => {
        localStorage.setItem('theme', next)
        window.dispatchEvent(new StorageEvent('storage', { key: 'theme', newValue: next, storageArea: localStorage }))
    }, theme)
    await page.waitForFunction((next) => document.documentElement.dataset.theme === next, theme, { timeout: 5000 })
    await page.waitForTimeout(250)
}

export const readTheme = (page) =>
    page.evaluate(() => ({
        name: document.documentElement.dataset.theme ?? null,
        colorScheme: getComputedStyle(document.documentElement).colorScheme,
        background: getComputedStyle(document.body).backgroundColor,
    }))

/** Returns by how many pixels the document is wider than the window. */
export const getOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

/** Returns the boxes of all visible elements that match, with their names. */
export const listBoxes = (page, selector) =>
    page.locator(selector).evaluateAll((elements) =>
        elements
            .map((element) => {
                const { x, y, width, height, right, bottom } = element.getBoundingClientRect()
                return {
                    x,
                    y,
                    width,
                    height,
                    right,
                    bottom,
                    label: element.getAttribute('aria-label') ?? (element.textContent ?? '').trim().slice(0, 40),
                }
            })
            .filter(({ width, height }) => width > 0 && height > 0),
    )

export const getBox = async (page, selector) => (await listBoxes(page, selector))[0] ?? null

export const getStyle = (page, selector, properties) =>
    page
        .locator(selector)
        .first()
        .evaluate((element, names) => Object.fromEntries(names.map((name) => [name, getComputedStyle(element)[name]])), properties)

/** Tells whether a box lies inside the window, at least `margin` pixels from each edge. */
export const isInWindow = (page, box, margin = 0) => {
    const { width, height } = page.viewportSize()
    const limit = margin - 0.6
    return box !== null && box.x >= limit && box.y >= limit && box.right <= width - limit && box.bottom <= height - limit
}

export const isNear = (value, expected, tolerance = 0.6) => typeof value === 'number' && Math.abs(value - expected) <= tolerance

export const waitFor = async (read, { timeout = 5000, interval = 100 } = {}) => {
    const end = Date.now() + timeout
    while (Date.now() < end) {
        const value = await read()
        if (value) return value
        await Bun.sleep(interval)
    }
    return read()
}

/** Reads what the mock hub received from one context. */
export const listRequests = async (context, { method, path, limit } = {}) => {
    const query = new URLSearchParams({
        scope: context.qa.scope,
        ...(method ? { method } : {}),
        ...(path ? { path } : {}),
        ...(limit ? { limit } : {}),
    })
    const { requests } = await (await fetch(`${MOCK}/__mock/requests?${query}`)).json()
    return requests
}

/** Presses Tab `count` times and tells where the focus went and how many focus lines are drawn there. */
export const walkFocus = async (page, count) => {
    const stops = []
    for (let step = 0; step < count; step += 1) {
        await page.keyboard.press('Tab')
        await page.waitForTimeout(250)
        stops.push(
            await page.evaluate(() => {
                const element = document.activeElement
                const probe = document.body.appendChild(document.createElement('span'))
                probe.style.color = 'var(--sp-ring)'
                const ring = getComputedStyle(probe).color
                probe.remove()
                const style = getComputedStyle(element)
                const shadows = style.boxShadow
                    .split(/,(?![^(]*\))/)
                    .filter((shadow) => shadow !== 'none' && !/ 0px 0px 0px 0px$/.test(shadow.trim()))
                const hasOutline = style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0
                const hasBorder = parseFloat(style.borderTopWidth) > 0 && style.borderTopColor === ring
                return {
                    tag: element.tagName.toLowerCase(),
                    label: element.getAttribute('aria-label') ?? (element.textContent ?? '').trim().slice(0, 30),
                    isInOverlay: element.closest('[role=dialog],[role=alertdialog]') !== null,
                    isVisible: element.matches(':focus-visible'),
                    lines: [hasOutline, shadows.length > 0, hasBorder].filter(Boolean).length,
                }
            }),
        )
    }
    return stops
}

/** In-page layout audit: overflow, radius, weight, shadow, double borders, row heights, bright surfaces. */
export const measure = async (page, { regions: regionSelectors = {} } = {}) =>
    page.evaluate(
        ({ overlaySelector, devSelector, regionEntries, minLineLength }) => {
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
            const isFloating = (element) => {
                const layer = layerOf(element)
                return layer !== null && getComputedStyle(layer).position === 'fixed'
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

            const regions = [['header', header], ...regionEntries.map(([name, selector]) => [name, document.querySelector(selector)])]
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
                if (visibleShadow.length > 0 && !overlay && !isFloating(element))
                    result.shadow.push(`${describe(element)} shadow=${style.boxShadow.slice(0, 90)}`)

                if (!overlay && !element.matches('a, button') && rect.width * rect.height > 4000 && !isTransparent(style.backgroundColor)) {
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
                        if (overlap < minLineLength) continue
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
        {
            overlaySelector: OVERLAY_SELECTOR,
            devSelector: DEV_CHROME_SELECTOR,
            minLineLength: MIN_LINE_LENGTH,
            regionEntries: Object.entries(regionSelectors),
        },
    )

export const formatResult = ({ status, id, check, detail }) => `${status} ${id} ${check}${detail ? ` :: ${detail}` : ''}`

const getStatus = (isPassed) => {
    if (isPassed === null) return 'INFO'
    return isPassed ? 'PASS' : 'FAIL'
}

const toDetail = (detail) => (typeof detail === 'string' ? detail : (JSON.stringify(detail) ?? '')).replace(/\s+/g, ' ').slice(0, 400)

/**
 * Collects results. `record(id, check, isPassed, detail)` prints one line, and `null` for `isPassed` marks a line that only informs.
 */
export const createRecorder = () => {
    const results = []
    const record = (id, check, isPassed, detail = '') => {
        const result = { id, check, status: getStatus(isPassed), detail: toDetail(detail) }
        results.push(result)
        console.log(formatResult(result))
    }
    return { results, record }
}

/** Runs the named checks, or all of them without names. The process ends with 1 when one fails. */
export const runChecks = async (checks, { names = [], recorder: { results, record } }) => {
    const unknown = names.filter((name) => !(name in checks))
    if (unknown.length > 0) throw new Error(`없는 확인이다: ${unknown.join(', ')} (있는 것: ${Object.keys(checks).join(', ')})`)

    for (const name of names.length > 0 ? names : Object.keys(checks)) {
        try {
            await checks[name]()
        } catch (error) {
            record(name, '확인이 끝나지 않음', false, String(error).split('\n')[0])
        }
    }
    const count = (status) => results.filter((result) => result.status === status).length
    console.log(`--- PASS ${count('PASS')} / FAIL ${count('FAIL')} / INFO ${count('INFO')}`)
    if (count('FAIL') > 0) process.exitCode = 1
}
