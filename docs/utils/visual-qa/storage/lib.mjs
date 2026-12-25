import { mkdirSync } from 'node:fs'
import { COMMON_MESSAGES } from '../../../../src/shared/i18n/common-messages'
import messages from '../../../../src/shared/storage/messages/ko.json'
import { getOrigin, getOutputPath, openContext as openSiteContext, openScreen as openSiteScreen, OVERLAY_SELECTOR, MOCK, settle } from '../lib.mjs'

/** Sentences of the site in Korean. The ones that every site shares are in `ui`. */
export const TEXT = { ...messages, ui: COMMON_MESSAGES.ko }

const LOCALE_COOKIE = 'storage-locale'
const BROWSER_LOCALE = { ko: 'ko-KR', en: 'en-US', ja: 'ja-JP' }

export const SITE = {
    id: 'storage',
    locale: BROWSER_LOCALE.ko,
    defaultTheme: 'light',
    cookies: { [LOCALE_COOKIE]: 'ko' },
    viewports: {
        380: { width: 380, height: 800 },
        768: { width: 768, height: 1024 },
        1024: { width: 1024, height: 768 },
        1280: { width: 1280, height: 800 },
        1920: { width: 1920, height: 1080 },
        2560: { width: 2560, height: 1440 },
        3840: { width: 3840, height: 2160 },
    },
}
export const BASE = getOrigin(SITE)
export const WIDTHS = [380, 768, 1024, 1280, 1920]

/** Returns the options of a context whose site shows another language. */
export const inLocale = (locale) => ({ locale: BROWSER_LOCALE[locale], siteCookies: { [LOCALE_COOKIE]: locale } })

/** Returns a folder for pictures next to the results. The path ends with '/'. */
export const shotsDir = (folder) => {
    const directory = getOutputPath(SITE, folder)
    mkdirSync(directory, { recursive: true })
    return `${directory}/`
}

export const MOBILE_HEADER_MAX_WIDTH = 767
export const expectedHeaderHeight = (width) => (width <= MOBILE_HEADER_MAX_WIDTH ? 40 : 44)
export const SUB_BAR_HEIGHT = 40
export const RAIL_WIDTH = 256
export const CONTEXT_PANEL_WIDTH = 320
export const MAX_FONT_WEIGHT = 600
export const TOUCH_MIN = 44
export const SMALL_CONTROL_MAX = 28
/** VirtualScroll thumbs stay visible hideDelayMs (1200ms default) after hover / scroll; wait that out after parking the pointer. */
const PARK_POINTER_SETTLE_MS = 1500

/** Expected corner radius per data-slot (the radius rules of Sharpening). */
export const RADIUS_POLICY = {
    control: 2,
    thumb: 1,
    structure: 0,
    controlSlots: [
        'button',
        'badge',
        'input',
        'textarea',
        'checkbox',
        'radio-group-item',
        'switch',
        'kbd',
        'alert',
        'avatar',
        'bubble',
        'attachment',
        'input-group',
        'toggle-group',
        'popover-trigger',
        'tooltip-content',
        'toggle',
        'dropdown-menu-item',
        'dropdown-menu-checkbox-item',
        'dropdown-menu-radio-item',
        'context-menu-item',
        'menubar-item',
        'select-item',
        'select-trigger',
        'native-select',
        'radio-group-indicator',
        'dialog-close',
        'sheet-close',
        'drawer-close',
    ],
    thumbSlots: ['switch-thumb', 'slider-thumb', 'virtual-scroll-thumb-x', 'virtual-scroll-thumb-y'],
    barSizes: ['bar', 'bar-sm', 'bar-icon'],
    barVariant: 'flush',
}

/** Surfaces allowed to own an elevation shadow (floating surfaces + floating scroll button). Toasts are not in the list. */
export const SHADOW_OWNER_SELECTOR = [
    'dialog-content',
    'alert-dialog-content',
    'sheet-content',
    'bar-sheet',
    'confirm-dialog',
    'name-dialog',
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

const DEV_CHROME_SELECTOR = 'nextjs-portal,.tsqd-parent-container,[data-nextjs-toast],[data-next-badge-root]'

/** Opens a context of this site. The theme `system` leaves the choice to the operating system, which is dark here. */
export const openContext = (browser, { theme, storage = {}, ...options } = {}) =>
    openSiteContext(
        browser,
        SITE,
        theme === 'system' ? { ...options, theme: 'dark', storage: { theme, ...storage } } : { ...options, theme, storage },
    )

export const consoleErrors = (messages) => messages.filter((message) => message.type !== 'warning')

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

/** Opens a screen of `screens.mjs`, then parks the pointer and scrolls back to the top, so neither shows in the picture. */
export const openScreen = async (page, screen) => {
    const opened = await openSiteScreen(page, screen)
    await settle(page, screen.settleMs ?? 400, screen.networkTimeout)
    if (screen.keepPointer !== true) await parkPointer(page)
    if (screen.keepScroll !== true) await scrollToTop(page)
    await waitScrollTracksHidden(page)
    return opened
}

/**
 * In-page layout audit: overflow, radius (per slot policy), weight, elevation shadows, ring lines, double borders,
 * line alignment (/storage y = header + sub bar, x = 256 rail line, rail border), scroll viewports, row heights,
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
                if (
                    radiusPolicy.barSizes.includes(element.getAttribute('data-size') ?? '') ||
                    element.getAttribute('data-variant') === radiusPolicy.barVariant
                )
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
                    .filter(
                        (part) => part && part !== 'none' && !/^(rgba\(0, 0, 0, 0\)|oklab\([^)]*\/ 0\)|oklch\([^)]*\/ 0\)|transparent) /.test(part),
                    )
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
                theme: {
                    className: root.className,
                    dataTheme: theme,
                    palette: root.dataset.palette ?? null,
                    radius: root.dataset.radius ?? null,
                    colorScheme: getComputedStyle(root).colorScheme,
                },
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
            const header =
                stickyHeader ?? [...document.querySelectorAll('header')].find((element) => element.getBoundingClientRect().height > 0) ?? null
            if (header) {
                const style = getComputedStyle(header)
                const rect = header.getBoundingClientRect()
                const inner = header.firstElementChild?.getBoundingClientRect()
                result.header = {
                    marked: !!stickyHeader,
                    height: rect.height,
                    innerHeight: inner?.height ?? null,
                    top: rect.top,
                    position: style.position,
                    borderBottom: style.borderBottomWidth,
                }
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
                        label:
                            (element.closest('aside,section,nav')?.getAttribute('aria-label') ??
                                element.closest('aside,section,nav')?.tagName.toLowerCase() ??
                                '?') + (element.closest('aside[aria-labelledby]') ? '(detail)' : ''),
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
                ...[...document.querySelectorAll('main aside, main section[aria-label], main nav')].map((element) => [
                    `${element.tagName.toLowerCase()}:${element.getAttribute('aria-label') ?? element.className.toString().slice(0, 24)}`,
                    element,
                ]),
            ]
            for (const [name, element] of regions) {
                if (!element) continue
                const rect = element.getBoundingClientRect()
                if (rect.width === 0) continue
                const overflow = element.scrollWidth - element.clientWidth
                const overflowX = getComputedStyle(element).overflowX
                if (overflow > 1 && (overflowX === 'auto' || overflowX === 'scroll'))
                    result.scrollersX.push(
                        `${name} scrollW=${element.scrollWidth} clientW=${element.clientWidth} (+${overflow}, overflow-x:${overflowX})`,
                    )
                else if (overflow > 1)
                    result.panelOverflow.push(`${name} scrollW=${element.scrollWidth} clientW=${element.clientWidth} (+${overflow})`)
                if (rect.right > root.clientWidth + 0.5)
                    result.panelOverflow.push(`${name} right=${rect.right.toFixed(1)} > viewport ${root.clientWidth}`)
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
                const maxRadius = Math.max(...radii)
                if (maxRadius > 0) {
                    const expected = expectedRadiusOf(element)
                    if (maxRadius > expected.max + 0.01) result.radius.push(`${expected.kind}>${expected.max}: ${describe(element)} r=${maxRadius}`)
                }
                const weight = Number(style.fontWeight)
                if (weight > maxWeight && [...element.childNodes].some((node) => node.nodeType === 3 && node.textContent.trim()))
                    result.weight.push(`${describe(element)} w=${weight}`)
                if (style.boxShadow !== 'none') {
                    const parts = shadowParts(style.boxShadow)
                    const elevation = parts.filter((item) => item.isElevation)
                    const rings = parts.filter((item) => !item.isElevation)
                    if (elevation.length) {
                        const isAllowed = element.matches(shadowOwnerSelector) || !!element.closest(floatingScrollSelector)
                        ;(isAllowed ? result.shadowAllowed : result.shadow).push(
                            `${describe(element)} shadow=${elevation
                                .map((item) => item.part)
                                .join(', ')
                                .slice(0, 110)}`,
                        )
                    }
                    if (rings.length) {
                        result.rings.push(
                            `${describe(element)} ${rings
                                .map((item) => item.part)
                                .join(', ')
                                .slice(0, 90)}`,
                        )
                        if (rings.some((item) => Math.abs(item.spread) > 1.01))
                            result.ringThick.push(
                                `${describe(element)} ${rings
                                    .map((item) => item.part)
                                    .join(', ')
                                    .slice(0, 90)}`,
                            )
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

            const scrolledMidwayAncestor = (element, axis) => {
                for (let current = element.parentElement; current && current !== document.body; current = current.parentElement) {
                    const overflow = axis === 'h' ? getComputedStyle(current).overflowY : getComputedStyle(current).overflowX
                    if (overflow !== 'auto' && overflow !== 'scroll') continue
                    const size =
                        axis === 'h'
                            ? [current.scrollTop, current.clientHeight, current.scrollHeight]
                            : [current.scrollLeft, current.clientWidth, current.scrollWidth]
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

            for (const control of document.querySelectorAll(
                'button, a[href], [role=button], [role=menuitem], [role=menuitemradio], [role=checkbox], [role=radio], [role=switch]',
            )) {
                if (isDev(control)) continue
                const rect = control.getBoundingClientRect()
                if (rect.width === 0 || rect.height === 0 || getComputedStyle(control).visibility === 'hidden') continue
                const labelledBy = control.getAttribute('aria-labelledby')
                const labelFor = control.id
                    ? [...document.querySelectorAll(`label[for="${CSS.escape(control.id)}"]`)].map((label) => label.textContent ?? '').join('')
                    : ''
                const named =
                    (control.getAttribute('aria-label') ?? '').trim() ||
                    (labelledBy
                        ? labelledBy
                              .split(/\s+/)
                              .map((id) => document.getElementById(id)?.textContent ?? '')
                              .join('')
                              .trim()
                        : '') ||
                    labelFor.trim() ||
                    (control.closest('label')?.textContent ?? '').trim() ||
                    (control.getAttribute('title') ?? '').trim() ||
                    (control.textContent ?? '').trim() ||
                    [...control.querySelectorAll('img[alt]')]
                        .map((image) => image.alt)
                        .join('')
                        .trim()
                if (!named)
                    result.unnamedControls.push(
                        `${control.tagName.toLowerCase()}@${Math.round(rect.left + rect.width / 2)},${Math.round(rect.top + rect.height / 2)} ${describe(control).slice(0, 80)}`,
                    )
            }

            for (const key of [
                'panelOverflow',
                'scrollersX',
                'radius',
                'weight',
                'shadow',
                'shadowAllowed',
                'rings',
                'ringThick',
                'doubleBorders',
                'scrollCoincidentBorders',
                'rowHeights',
                'innerOverflow',
                'brightInDark',
                'darkInLight',
                'textClipped',
                'unnamedControls',
            ]) {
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
 * Coarse-pointer touch audit, without scrolling the page:
 * every visible button of 28px or less (checkbox / radio / switch excluded) must be hit at its center and reach 44px hit runs
 * horizontally and vertically (elementFromPoint, so the `::after` expansion counts), and centers of two such buttons must be
 * at least 44px apart on the larger axis. Buttons whose center is outside the viewport are skipped.
 */
export const touchTargets = async (page, { maxControl = SMALL_CONTROL_MAX, min = TOUCH_MIN, scanLimit = 40 } = {}) =>
    page.evaluate(
        ({ maxControl, min, scanLimit, devSelector }) => {
            const viewportWidth = document.documentElement.clientWidth
            const viewportHeight = window.innerHeight
            const controls = [
                ...document.querySelectorAll(
                    'button:not([role=checkbox]):not([role=radio]):not([role=switch]), a[data-slot=button], [role=menuitem]',
                ),
            ]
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
                    for (let distance = 1; distance <= scanLimit; distance += 1)
                        if (!isHit(centerX + stepX * distance, centerY + stepY * distance)) return distance - 1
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
                tooSmall: tooSmall
                    .map(
                        (item) =>
                            `${item.name} ${item.size} hit=${item.hitWidth}x${item.hitHeight} after=${item.afterSize}${item.isCenterHit ? '' : ' center-miss'}`,
                    )
                    .slice(0, 30),
                crowded: crowded.slice(0, 30),
            }
        },
        { maxControl, min, scanLimit, devSelector: DEV_CHROME_SELECTOR },
    )

/** Calls the mock hub as the visitor of a context, for example to add folders before a screen opens. */
export const mockApi = async (context, path, { method = 'GET', body } = {}) => {
    const response = await fetch(`${MOCK}${path}`, {
        method,
        headers: { 'cookie': `better-auth.session_token=user; better-auth.mock_scope=${context.qa.scope}`, 'content-type': 'application/json' },
        ...(body ? { body: JSON.stringify(body) } : {}),
    })
    const json = await response.json()
    if (!json.success) throw new Error(`mockApi ${method} ${path}: ${JSON.stringify(json.error ?? json)}`)
    return json.data
}
