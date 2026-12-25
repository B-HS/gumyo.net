import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import {
    attachConsole,
    BASE,
    consoleErrors,
    createRecorder,
    gotoApp,
    launch,
    MOCK,
    openContext,
    OUTPUT,
    settle,
    SHOTS,
    WIDTHS,
    THEMES,
    expectedHeaderHeight,
} from './lib.mjs'

const argv = process.argv.slice(2)
const tagIndex = argv.indexOf('--tag')
const TAG = tagIndex >= 0 ? argv[tagIndex + 1] : 'run'
const only = argv.filter((arg, index) => !arg.startsWith('--') && argv[index - 1] !== '--tag')

const browser = await launch()
const { results, record } = createRecorder()
const shotPaths = []

const LIST_ROW = 'main [data-index="0"]'
const HEADER = "header[data-sticky-chrome='header']"

const shot = async (page, name, options = {}) => {
    const path = `${SHOTS}shell-${TAG}-${name}.png`
    await page.screenshot({ path, ...options })
    shotPaths.push(path)
    return path
}

const withPage = async (
    { path = '/ko/mail', width = 1280, theme = 'dark', cookies = {}, storage = {}, ready = LIST_ROW, coarse = false, height, session = 'user' },
    run,
) => {
    const context = await openContext(browser, { width, theme, cookies, storage, coarse, height, session })
    const page = await context.newPage()
    const messages = attachConsole(page)
    const id = `${width}-${theme}`
    try {
        await gotoApp(page, path, { ready, extra: 500 })
        await run({ page, context, id })
    } catch (error) {
        record(id, 'run-error', false, String(error).split('\n')[0].slice(0, 300))
    } finally {
        const errors = consoleErrors(messages).filter(
            (item) => !/ERR_UNKNOWN_URL_SCHEME/.test(item.text) && !(cookies.mock_fail && /status of 500/.test(item.text)),
        )
        if (errors.length)
            record(
                id,
                'console-errors',
                false,
                errors
                    .map((item) => item.text)
                    .join(' || ')
                    .slice(0, 400),
            )
        await context.close()
    }
}

const requestsFor = async (context, path, method) => {
    const query = new URLSearchParams({ scope: context.qa.scope, ...(path ? { path } : {}), ...(method ? { method } : {}) })
    const response = await fetch(`${MOCK}/__mock/requests?${query}`)
    const json = await response.json()
    return Array.isArray(json) ? json : (json.requests ?? json.data ?? [])
}

const orderRequests = async (context) =>
    (await requestsFor(context, '/api/mail/accounts/order', 'PUT')).map((entry) => ({ ids: entry.body?.accountIds, status: entry.status }))

const waitFor = async (predicate, { timeout = 5000, interval = 100 } = {}) => {
    const start = Date.now()
    while (Date.now() - start < timeout) {
        const value = await predicate()
        if (value) return value
        await new Promise((resolve) => setTimeout(resolve, interval))
    }
    return predicate()
}

const sidebarAccountNames = (page) =>
    page.evaluate(() =>
        [...document.querySelectorAll('aside[data-slot=sidebar] section[aria-label]')].map((section) => section.getAttribute('aria-label')),
    )

const switcherLabel = (page) => page.evaluate(() => document.querySelector(`header [aria-haspopup=menu] span.truncate`)?.textContent ?? null)

const rectInViewport = (rect, viewport) =>
    rect.x >= -0.5 && rect.y >= -0.5 && rect.right <= viewport.width + 0.5 && rect.bottom <= viewport.height + 0.5

const openSurfaceRect = (page) =>
    page.evaluate(() => {
        const surface = [
            ...document.querySelectorAll(
                '[data-slot=dropdown-menu-content],[data-slot=popover-content],[data-slot=context-menu-content],[data-slot=dropdown-menu-sub-content]',
            ),
        ].filter((element) => element.getBoundingClientRect().width > 0)
        return surface.map((element) => {
            const rect = element.getBoundingClientRect()
            return {
                slot: element.dataset.slot,
                x: rect.x,
                y: rect.y,
                right: rect.right,
                bottom: rect.bottom,
                width: rect.width,
                height: rect.height,
            }
        })
    })

const headerGeometry = (page) =>
    page.evaluate((selector) => {
        const header = document.querySelector(selector)
        if (!header) return null
        const row = header.firstElementChild
        const headerRect = header.getBoundingClientRect()
        const rowRect = row.getBoundingClientRect()
        const visible = (element) => {
            const rect = element.getBoundingClientRect()
            return rect.width > 0 && rect.height > 0 && getComputedStyle(element).display !== 'none'
        }
        const cells = [...row.querySelectorAll('button, form, a, [role=search]')].filter(visible).map((element) => {
            const rect = element.getBoundingClientRect()
            return {
                label: element.getAttribute('aria-label') ?? element.tagName.toLowerCase(),
                top: rect.top,
                bottom: rect.bottom,
                left: rect.left,
                right: rect.right,
                width: rect.width,
                height: rect.height,
                clipped: element.scrollWidth - element.clientWidth > 1,
            }
        })
        const inputGroup = row.querySelector('[data-slot=input-group]')?.getBoundingClientRect()
        const texts = [...row.querySelectorAll('span')]
            .filter(visible)
            .map((element) => ({
                text: element.textContent.trim().slice(0, 30),
                lines: Math.round(element.getBoundingClientRect().height / parseFloat(getComputedStyle(element).lineHeight || '16')),
            }))
        return {
            height: headerRect.height,
            bottom: headerRect.bottom,
            rowHeight: rowRect.height,
            borderOn:
                getComputedStyle(header).borderBottomWidth !== '0px' ? 'header' : getComputedStyle(row).borderBottomWidth !== '0px' ? 'row' : 'none',
            rowScroll: { sw: row.scrollWidth, cw: row.clientWidth, sh: row.scrollHeight, ch: row.clientHeight },
            cells,
            inputGroupHeight: inputGroup?.height ?? null,
            texts,
            viewport: window.innerWidth,
        }
    }, HEADER)

const CHECKS = {
    header: async () => {
        for (const width of WIDTHS) {
            for (const theme of THEMES) {
                await withPage({ width, theme }, async ({ page, id }) => {
                    const geometry = await headerGeometry(page)
                    const expected = expectedHeaderHeight(width)
                    record(
                        `header-${id}`,
                        'header-height',
                        Math.abs(geometry.height - expected) < 0.5,
                        `h=${geometry.height} row=${geometry.rowHeight} border=${geometry.borderOn} expected=${expected}`,
                    )
                    const tops = new Set(geometry.cells.map((cell) => Math.round(cell.top)))
                    const outside = geometry.cells.filter((cell) => cell.top < -0.5 || cell.bottom > geometry.bottom + 0.5)
                    record(
                        `header-${id}`,
                        'header-one-line',
                        outside.length === 0 && geometry.rowScroll.sh <= geometry.rowScroll.ch,
                        `cellTops=${[...tops].join('/')} outside=${outside.map((cell) => cell.label).join(',')} row sh/ch=${geometry.rowScroll.sh}/${geometry.rowScroll.ch}`,
                    )
                    const clipped = geometry.cells.filter((cell) => cell.clipped || cell.right > geometry.viewport + 0.5 || cell.left < -0.5)
                    record(
                        `header-${id}`,
                        'header-cells-not-clipped',
                        clipped.length === 0 && geometry.rowScroll.sw <= geometry.rowScroll.cw,
                        clipped.map((cell) => `${cell.label}(${cell.left.toFixed(0)}-${cell.right.toFixed(0)})`).join(',') ||
                            `cells=${geometry.cells.length}`,
                    )
                    const barCells = geometry.cells.filter((cell) => cell.label !== 'form' && cell.height > 30)
                    const barHeights = [...new Set(barCells.map((cell) => Math.round(cell.height)))]
                    record(`header-${id}`, 'header-bar-cells-same-height', barHeights.length <= 1, `barCellHeights=${barHeights.join('/')}`)
                    record(`header-${id}`, 'search-input-height', null, `inputGroup=${geometry.inputGroupHeight} barCell=${barHeights.join('/')}`)
                    const search = geometry.cells.find((cell) => cell.label === 'form')
                    if (width === 380) {
                        record(
                            `header-${id}`,
                            'search-cell-width-380',
                            (search?.width ?? 0) >= 180,
                            `searchForm=${search?.width?.toFixed(0)} cells=${geometry.cells.map((cell) => `${cell.label}:${cell.width.toFixed(0)}`).join(' ')}`,
                        )
                    }
                    if (theme === 'dark' || width === 380) await shot(page, `header-${width}-${theme}`, { clip: { x: 0, y: 0, width, height: 120 } })
                })
            }
        }
    },

    headerMenus: async () => {
        for (const width of WIDTHS) {
            const theme = width === 1280 ? 'light' : 'dark'
            await withPage(
                {
                    width,
                    theme,
                    storage: {
                        'mail-recent-searches': JSON.stringify([
                            '회의 from:minji',
                            'invoice has:attachment',
                            '아주 긴 최근 검색어 문자열이 들어가면 팝오버 폭은 어떻게 되는지 확인하기 위한 값',
                        ]),
                    },
                },
                async ({ page, id }) => {
                    const viewport = page.viewportSize()
                    const check = async (label, open) => {
                        await open()
                        await page.waitForTimeout(350)
                        const surfaces = await openSurfaceRect(page)
                        const outside = surfaces.filter((surface) => !rectInViewport(surface, viewport))
                        record(
                            `menus-${id}`,
                            `${label}-in-viewport`,
                            surfaces.length > 0 && outside.length === 0,
                            surfaces
                                .map(
                                    (surface) =>
                                        `${surface.slot}:${surface.x.toFixed(0)},${surface.y.toFixed(0)}-${surface.right.toFixed(0)},${surface.bottom.toFixed(0)}`,
                                )
                                .join(' ') || 'none open',
                        )
                        await shot(page, `menu-${label}-${width}-${theme}`)
                        await page.keyboard.press('Escape')
                        await page.waitForTimeout(250)
                    }
                    await check('user-menu', () => page.getByRole('button', { name: '사용자 메뉴' }).click())
                    if (width < 1024) {
                        await page.getByRole('button', { name: '사용자 메뉴' }).click()
                        await page.waitForTimeout(250)
                        await page.getByRole('menuitem', { name: '계정 전환' }).hover()
                        await page
                            .getByRole('menuitem', { name: '계정 전환' })
                            .press('ArrowRight')
                            .catch(() => {})
                        await page.waitForTimeout(350)
                        const surfaces = await openSurfaceRect(page)
                        const outside = surfaces.filter((surface) => !rectInViewport(surface, viewport))
                        record(
                            `menus-${id}`,
                            'user-menu-account-sub-in-viewport',
                            surfaces.length >= 2 && outside.length === 0,
                            surfaces.map((surface) => `${surface.slot}:${surface.x.toFixed(0)}-${surface.right.toFixed(0)}`).join(' '),
                        )
                        await shot(page, `menu-user-sub-${width}-${theme}`)
                        await page.keyboard.press('Escape')
                        await page.keyboard.press('Escape')
                        await page.waitForTimeout(250)
                    }
                    if (width >= 1024) {
                        await check('account-switcher', () =>
                            page
                                .getByRole('button', { name: /계정 전환/ })
                                .first()
                                .click(),
                        )
                        await check('view-mode', () => page.getByRole('button', { name: '레이아웃' }).click())
                    }
                    await check('recent-search', () => page.getByRole('textbox', { name: '메일 검색...' }).click())
                },
            )
        }
    },

    themeCycle: async () => {
        await withPage({ width: 1280, theme: 'light' }, async ({ page, id }) => {
            const readTheme = () =>
                page.evaluate(() => ({
                    attr: document.documentElement.dataset.theme,
                    cls: document.documentElement.className,
                    stored: localStorage.getItem('theme'),
                }))
            const states = [await readTheme()]
            for (let step = 0; step < 3; step += 1) {
                await page.getByRole('button', { name: /^테마:/ }).click()
                await page.waitForTimeout(300)
                states.push(await readTheme())
            }
            const stored = states.map((state) => state.stored)
            record(
                `theme-${id}`,
                'theme-cycle-light-dark-system-light',
                stored.join('>') === 'light>dark>system>light',
                states.map((state) => `${state.stored}:${state.attr}`).join(' > '),
            )
            const darkStep = states[1]
            record(`theme-${id}`, 'theme-dark-applied', darkStep.attr === 'dark' && /\bdark\b/.test(darkStep.cls), `${darkStep.attr} ${darkStep.cls}`)
            const label = await page.getByRole('button', { name: /^테마:/ }).getAttribute('aria-label')
            record(`theme-${id}`, 'theme-label', label === '테마: 라이트 모드 (클릭 시 다크 모드)', label)
        })
    },

    sidebarWidths: async () => {
        for (const width of [1024, 1280, 1920]) {
            for (const theme of THEMES) {
                await withPage({ width, theme }, async ({ page, id }) => {
                    const measureShell = () =>
                        page.evaluate((selector) => {
                            const aside = document.querySelector('aside[data-slot=sidebar]').getBoundingClientRect()
                            const header = document.querySelector(selector)
                            const cell = [...header.firstElementChild.children].find((child) => child.getBoundingClientRect().width > 0)
                            const bars = [...document.querySelectorAll('.h-sub-bar, [data-slot=sidebar-header]')]
                                .filter((element) => !element.closest('[role=dialog],[data-radix-popper-content-wrapper]'))
                                .map((element) => element.getBoundingClientRect())
                                .filter((rect) => rect.width > 0 && rect.top < 120)
                                .map((rect) => rect.bottom)
                            const nav = document.querySelector('aside[data-slot=sidebar] nav')
                            return {
                                aside: aside.width,
                                asideRight: aside.right,
                                cellRight: cell.getBoundingClientRect().right,
                                bars,
                                navOverflow: nav.scrollHeight - nav.clientHeight,
                                navScrollW: nav.scrollWidth - nav.clientWidth,
                            }
                        }, HEADER)
                    const expanded = await measureShell()
                    record(`sidebar-${id}`, 'expanded-256', Math.abs(expanded.aside - 256) < 0.5, `aside=${expanded.aside}`)
                    record(
                        `sidebar-${id}`,
                        'switcher-edge-expanded',
                        Math.abs(expanded.cellRight - expanded.asideRight) < 0.5,
                        `cell=${expanded.cellRight} aside=${expanded.asideRight}`,
                    )
                    record(
                        `sidebar-${id}`,
                        'bars-bottom-84',
                        expanded.bars.every((bottom) => Math.abs(bottom - 84) < 0.5),
                        `bars=${expanded.bars.join('/')}`,
                    )
                    record(
                        `sidebar-${id}`,
                        'package-nav-no-nested-scroll',
                        expanded.navOverflow <= 0 && expanded.navScrollW <= 0,
                        `nav overflowY=${expanded.navOverflow} overflowX=${expanded.navScrollW}`,
                    )
                    await page.keyboard.press('Control+b')
                    await page.waitForTimeout(450)
                    const collapsed = await measureShell()
                    record(`sidebar-${id}`, 'ctrl-b-collapses-48', Math.abs(collapsed.aside - 48) < 0.5, `aside=${collapsed.aside}`)
                    record(
                        `sidebar-${id}`,
                        'switcher-edge-collapsed',
                        Math.abs(collapsed.cellRight - collapsed.asideRight) < 0.5,
                        `cell=${collapsed.cellRight} aside=${collapsed.asideRight}`,
                    )
                    record(
                        `sidebar-${id}`,
                        'collapsed-bars-bottom-84',
                        collapsed.bars.every((bottom) => Math.abs(bottom - 84) < 0.5),
                        `bars=${collapsed.bars.join('/')}`,
                    )
                    record(
                        `sidebar-${id}`,
                        'collapsed-nav-no-nested-scroll',
                        collapsed.navOverflow <= 0 && collapsed.navScrollW <= 0,
                        `nav overflowY=${collapsed.navOverflow} overflowX=${collapsed.navScrollW}`,
                    )
                    const stored = await page.evaluate(() => localStorage.getItem('mail-sidebar-collapsed'))
                    record(`sidebar-${id}`, 'collapse-stored', stored === 'true', `stored=${stored}`)
                    if (width === 1280) await shot(page, `collapsed-${width}-${theme}`)
                    await page.reload({ waitUntil: 'domcontentloaded' })
                    await page.waitForSelector(LIST_ROW, { timeout: 20000 })
                    await settle(page, 600)
                    const reloaded = await measureShell()
                    record(`sidebar-${id}`, 'collapse-survives-reload', Math.abs(reloaded.aside - 48) < 0.5, `aside=${reloaded.aside}`)
                    await page.keyboard.press('Meta+b')
                    await page.waitForTimeout(450)
                    const expandedAgain = await measureShell()
                    record(`sidebar-${id}`, 'meta-b-expands', Math.abs(expandedAgain.aside - 256) < 0.5, `aside=${expandedAgain.aside}`)
                })
            }
        }
    },

    accountTree: async () => {
        for (const theme of THEMES) {
            await withPage({ width: 1280, theme }, async ({ page, context, id }) => {
                const gmail = page.locator('aside[data-slot=sidebar] section[aria-label="me@gmail.example"]')
                const toggle = gmail.locator('button[aria-expanded]')
                const before = await toggle.getAttribute('aria-expanded')
                await toggle.click()
                await page.waitForTimeout(250)
                const after = await toggle.getAttribute('aria-expanded')
                const unreadShown = await gmail
                    .locator('button[aria-expanded] span.font-mono')
                    .first()
                    .textContent()
                    .catch(() => null)
                const listHidden = await gmail.locator('ul').evaluate((element) => element.hidden)
                record(
                    `tree-${id}`,
                    'account-collapse-toggle',
                    before === 'true' && after === 'false' && listHidden,
                    `before=${before} after=${after} ulHidden=${listHidden}`,
                )
                record(`tree-${id}`, 'collapsed-account-unread-sum', unreadShown === '152', `shown=${unreadShown}`)
                await shot(page, `tree-collapsed-gmail-1280-${theme}`, { clip: { x: 0, y: 0, width: 320, height: 500 } })
                await toggle.click()
                await page.waitForTimeout(200)
                const naver = page.locator('aside[data-slot=sidebar] section[aria-label="me@naver.example"]')
                const errorButton = naver.getByRole('button', { name: '마지막 동기화에 실패했습니다. 클릭해 다시 시도하세요.' })
                record(`tree-${id}`, 'sync-error-button', (await errorButton.count()) === 1, `count=${await errorButton.count()}`)
                const geometry = await page.evaluate(() => {
                    const scroller = document.querySelector('aside[data-slot=sidebar] .scrollbar-none')
                    const scrollerRect = scroller.getBoundingClientRect()
                    const buttons = [...document.querySelectorAll('aside[data-slot=sidebar] section button[aria-label="지금 동기화"]')].map(
                        (element) => element.getBoundingClientRect(),
                    )
                    return { scrollerRight: scrollerRect.right, gaps: buttons.map((rect) => scrollerRect.right - rect.right) }
                })
                record(`tree-${id}`, 'sync-button-end-gap', null, `gap from scroller end=${geometry.gaps.map((gap) => gap.toFixed(0)).join('/')}`)
                await gmail.getByRole('button', { name: '지금 동기화' }).click()
                const syncs = await waitFor(async () =>
                    (await requestsFor(context, '/api/mail/sync', 'POST')).filter((entry) => /incremental|sync/.test(entry.path)),
                )
                record(
                    `tree-${id}`,
                    'sync-button-request',
                    syncs.length >= 1,
                    syncs
                        .map((entry) => `${entry.path} ${JSON.stringify(entry.body)}`)
                        .join(' | ')
                        .slice(0, 200),
                )
                await page.getByRole('button', { name: '받은편지함' }).nth(1).click()
                await page.waitForTimeout(800)
                const url = new URL(page.url())
                record(
                    `tree-${id}`,
                    'folder-select-url',
                    url.searchParams.get('accountId') === '12' && url.searchParams.get('folderId') === '1201',
                    url.search,
                )
            })
        }
    },

    collapsedRail: async () => {
        for (const width of [1024, 1920]) {
            for (const theme of THEMES) {
                await withPage({ width, theme, storage: { 'mail-sidebar-collapsed': 'true' } }, async ({ page }) => {
                    const badges = await page.evaluate(() => {
                        const aside = document.querySelector('aside[data-slot=sidebar]').getBoundingClientRect()
                        return [...document.querySelectorAll('aside[data-slot=sidebar] [role=group]:first-of-type > button')].map((button) => {
                            const avatar = button.querySelector('[data-slot=avatar]')?.getBoundingClientRect()
                            const badge = button.querySelector('span[aria-hidden=true]')?.getBoundingClientRect()
                            const buttonRect = button.getBoundingClientRect()
                            if (!badge || !avatar) return { label: button.getAttribute('aria-label'), badge: null }
                            const overlapX = Math.min(badge.right, avatar.right) - Math.max(badge.left, avatar.left)
                            const overlapY = Math.min(badge.bottom, avatar.bottom) - Math.max(badge.top, avatar.top)
                            return {
                                label: button.getAttribute('aria-label'),
                                text: button.querySelector('span[aria-hidden=true]').textContent,
                                overlap: overlapX > 0 && overlapY > 0 ? `${overlapX.toFixed(1)}x${overlapY.toFixed(1)}` : null,
                                badgeRight: badge.right,
                                railInner: aside.right - 1,
                                badgeTop: badge.top,
                                buttonTop: buttonRect.top,
                                buttonBottom: buttonRect.bottom,
                                badgeBottom: badge.bottom,
                                badgeBg: getComputedStyle(button.querySelector('span[aria-hidden=true]')).backgroundColor,
                            }
                        })
                    })
                    const withBadge = badges.filter((badge) => badge.text)
                    const isTransparent = (color) => /rgba\(0, 0, 0, 0\)|transparent|\/ 0\)$/.test(color)
                    const bareOverlap = withBadge.filter((badge) => badge.overlap && isTransparent(badge.badgeBg))
                    record(
                        `rail-${width}-${theme}`,
                        'rail-badge-opaque-where-over-avatar',
                        withBadge.length > 0 && bareOverlap.length === 0,
                        withBadge.map((badge) => `${badge.text}:${badge.overlap ?? 'clear'}:${badge.badgeBg}`).join(' '),
                    )
                    const tooTight = withBadge.filter(
                        (badge) =>
                            badge.railInner - badge.badgeRight < 2.5 || badge.badgeTop < badge.buttonTop || badge.badgeBottom > badge.buttonBottom,
                    )
                    record(
                        `rail-${width}-${theme}`,
                        'rail-badge-inside-rail',
                        tooTight.length === 0,
                        withBadge.map((badge) => `${badge.text}: endGap=${(badge.railInner - badge.badgeRight).toFixed(1)}`).join(' '),
                    )
                    const labels = badges.map((badge) => badge.label)
                    record(
                        `rail-${width}-${theme}`,
                        'rail-account-labels',
                        labels.every((label) => /안읽은 메일/.test(label ?? '')),
                        labels.join(' | '),
                    )
                    await shot(page, `rail-${width}-${theme}`, { clip: { x: 0, y: 0, width: 200, height: 420 }, scale: 'device' })
                    const zoomPage = page
                    await zoomPage.screenshot({
                        path: `${SHOTS}shell-${TAG}-rail-zoom-${width}-${theme}.png`,
                        clip: { x: 0, y: 84, width: 60, height: 120 },
                    })
                    shotPaths.push(`${SHOTS}shell-${TAG}-rail-zoom-${width}-${theme}.png`)
                    await page.locator('aside[data-slot=sidebar] [role=group] > button').nth(1).click()
                    await page.waitForTimeout(700)
                    const url = new URL(page.url())
                    record(`rail-${width}-${theme}`, 'rail-account-switch', url.searchParams.get('accountId') === '12', url.search)
                })
            }
        }
    },

    mobileSheet: async () => {
        for (const width of [380, 768]) {
            for (const theme of THEMES) {
                await withPage({ width, theme, path: '/ko/mail?accountId=11' }, async ({ page, id }) => {
                    await page.getByRole('button', { name: '사이드바 열기' }).click()
                    await page.waitForSelector('[data-slot=sheet-content]', { timeout: 10000 })
                    await page.waitForTimeout(500)
                    const info = await page.evaluate(() => {
                        const sheet = document.querySelector('[data-slot=sheet-content]')
                        const rect = sheet.getBoundingClientRect()
                        const kbd = sheet.querySelector('kbd, [data-slot=kbd]')
                        const footer = sheet.lastElementChild
                        return {
                            width: rect.width,
                            hasKbd: !!kbd && kbd.getBoundingClientRect().width > 0,
                            safeTop: sheet.className.includes('safe-area-inset-top'),
                            safeBottom: footer.className.includes('safe-area-inset-bottom'),
                            nav: sheet.querySelector('nav')?.getAttribute('aria-label'),
                            navOverflowX: (sheet.querySelector('nav')?.scrollWidth ?? 0) - (sheet.querySelector('nav')?.clientWidth ?? 0),
                        }
                    })
                    record(`sheet-${id}`, 'sheet-width-288', Math.abs(info.width - 288) < 0.5, `w=${info.width}`)
                    record(`sheet-${id}`, 'sheet-safe-area', info.safeTop && info.safeBottom, `top=${info.safeTop} bottom=${info.safeBottom}`)
                    record(`sheet-${id}`, 'sheet-no-shortcut-kbd', !info.hasKbd, `kbd visible=${info.hasKbd}`)
                    record(`sheet-${id}`, 'sheet-nav-no-overflow-x', info.navOverflowX <= 0, `overflowX=${info.navOverflowX}`)
                    await shot(page, `sheet-open-${width}-${theme}`)
                    await page.waitForTimeout(1200)
                    await shot(page, `sheet-settled-${width}-${theme}`)
                    await page
                        .locator('[data-slot=sheet-content] section[aria-label="me@naver.example"]')
                        .getByRole('button', { name: /스팸/ })
                        .click()
                    await page.waitForTimeout(800)
                    const isOpen = await page.locator('[data-slot=sheet-content]').count()
                    const url = new URL(page.url())
                    record(
                        `sheet-${id}`,
                        'folder-select-closes-sheet',
                        isOpen === 0 && url.searchParams.get('folderId') === '1205',
                        `sheetCount=${isOpen} ${url.search}`,
                    )
                })
            }
        }
    },

    coarse: async () => {
        for (const width of [380, 1280]) {
            await withPage({ width, theme: 'light', coarse: true, path: '/ko/mail?accountId=11' }, async ({ page, id }) => {
                const isCoarse = await page.evaluate(() => matchMedia('(pointer: coarse)').matches)
                record(`coarse-${id}`, 'coarse-emulated', isCoarse)
                if (width < 1024) {
                    await page.getByRole('button', { name: '사이드바 열기' }).click()
                    await page.waitForSelector('[data-slot=sheet-content]', { timeout: 10000 })
                    await page.waitForTimeout(500)
                }
                const root = width < 1024 ? '[data-slot=sheet-content]' : 'aside[data-slot=sidebar]'
                const info = await page.evaluate((rootSelector) => {
                    const container = document.querySelector(rootSelector)
                    const scroller = container.querySelector('.scrollbar-none')
                    const scrollerRect = scroller.getBoundingClientRect()
                    const kbd = container.querySelector('kbd, [data-slot=kbd]')
                    const buttons = [
                        ...container.querySelectorAll('section button[aria-label="지금 동기화"], section button[aria-label^="마지막 동기화"]'),
                    ].map((button) => {
                        const rect = button.getBoundingClientRect()
                        const after = getComputedStyle(button, '::after')
                        const afterWidth = parseFloat(after.width) || 0
                        const afterEnd = rect.left + rect.width / 2 + afterWidth / 2
                        return { width: rect.width, afterWidth, clippedEnd: Math.max(0, afterEnd - scrollerRect.right) }
                    })
                    return { kbdVisible: !!kbd && kbd.getBoundingClientRect().width > 0, buttons }
                }, root)
                record(`coarse-${id}`, 'coarse-no-shortcut-kbd', !info.kbdVisible, `kbd=${info.kbdVisible}`)
                const clipped = info.buttons.filter((button) => button.clippedEnd > 0.5)
                record(
                    `coarse-${id}`,
                    'coarse-sync-touch-not-clipped',
                    info.buttons.length > 0 && clipped.length === 0,
                    info.buttons.map((button) => `${button.width}/${button.afterWidth} clip=${button.clippedEnd.toFixed(1)}`).join(' '),
                )
                await page
                    .locator(width < 1024 ? '[data-slot=sheet-content]' : 'aside[data-slot=sidebar]')
                    .getByRole('button', { name: '계정 순서 편집' })
                    .click()
                await page.waitForSelector('[aria-label$="순서 변경"]', { timeout: 10000 })
                const handle = await page.locator('[aria-label$="순서 변경"]').first().boundingBox()
                record(`coarse-${id}`, 'coarse-handle-44', handle.width >= 43.5 && handle.height >= 43.5, `handle=${handle.width}x${handle.height}`)
                await shot(page, `coarse-reorder-${width}-light`)
            })
        }
    },

    flows: async () => {
        await withPage({ width: 1280, theme: 'light', path: '/ko/mail?accountId=11' }, async ({ page, context, id }) => {
            const input = page.getByRole('textbox', { name: '메일 검색...' })
            await input.click()
            await input.pressSequentially('invoice', { delay: 30 })
            await page.waitForTimeout(700)
            record(`flows-${id}`, 'search-debounce-url', new URL(page.url()).searchParams.get('q') === 'invoice', new URL(page.url()).search)
            await input.press('Enter')
            await page.waitForTimeout(400)
            const stored = await page.evaluate(() => localStorage.getItem('mail-recent-searches'))
            record(`flows-${id}`, 'search-enter-saves-recent', /invoice/.test(stored ?? ''), `stored=${stored}`)
            await input.press('Escape')
            await page.waitForTimeout(500)
            record(
                `flows-${id}`,
                'search-escape-clears',
                !new URL(page.url()).searchParams.get('q') && (await input.inputValue()) === '',
                new URL(page.url()).search,
            )
            await input.fill('meeting')
            await page.waitForTimeout(600)
            await page.getByRole('button', { name: '검색 지우기' }).click()
            await page.waitForTimeout(500)
            record(`flows-${id}`, 'search-clear-button', !new URL(page.url()).searchParams.get('q'), new URL(page.url()).search)
            await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur())
            await page.waitForTimeout(200)
            await input.click()
            await page.waitForTimeout(300)
            const recentItem = page.locator('[data-slot=popover-content] li button').first()
            await recentItem.click()
            await page.waitForTimeout(500)
            record(`flows-${id}`, 'recent-select-searches', new URL(page.url()).searchParams.get('q') === 'invoice', new URL(page.url()).search)
            await input.press('Escape')
            await page.waitForTimeout(300)
            await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur())
            await input.click()
            await page.waitForTimeout(300)
            await page.locator('[data-slot=popover-content]').getByRole('button', { name: '삭제', exact: true }).first().click()
            await page.waitForTimeout(300)
            const afterRemove = await page.evaluate(() => localStorage.getItem('mail-recent-searches'))
            record(`flows-${id}`, 'recent-remove', !/invoice/.test(afterRemove ?? ''), `stored=${afterRemove}`)
            await page.keyboard.press('Escape')

            await page.getByRole('button', { name: '사이드바 접기' }).click()
            await page.waitForTimeout(400)
            const asideWidth = await page.evaluate(() => document.querySelector('aside[data-slot=sidebar]').getBoundingClientRect().width)
            record(`flows-${id}`, 'collapse-button', Math.abs(asideWidth - 48) < 0.5, `aside=${asideWidth}`)
            await page.getByRole('button', { name: '사이드바 펼치기' }).click()
            await page.waitForTimeout(400)

            await page.locator('aside[data-slot=sidebar] section[aria-label="me@gmail.example"]').getByRole('button', { name: '중요 메일' }).click()
            await page.waitForTimeout(500)
            record(`flows-${id}`, 'starred-select', new URL(page.url()).searchParams.get('starred') === 'true', new URL(page.url()).search)

            await page
                .locator('aside[data-slot=sidebar] section[aria-label="me@gmail.example"]')
                .getByRole('button', { name: /^스팸/ })
                .click({ button: 'right' })
            await page.waitForTimeout(300)
            await page.getByRole('menuitem', { name: '모두 읽음 처리' }).click()
            const markAll = await waitFor(async () => {
                const list = await requestsFor(context, '/api/mail/messages/mark-all-read', 'POST')
                return list.length ? list : null
            })
            record(
                `flows-${id}`,
                'folder-context-mark-all-read',
                JSON.stringify(markAll?.[0]?.body ?? {}).includes('1105'),
                JSON.stringify(markAll?.map((entry) => entry.body)),
            )

            await page.locator('aside[data-slot=sidebar] section[aria-label="me@naver.example"] button[aria-expanded]').click({ button: 'right' })
            await page.waitForTimeout(300)
            await page.getByRole('menuitem', { name: '동기화', exact: true }).click()
            const syncs = await waitFor(async () => {
                const list = (await requestsFor(context, '/api/mail/sync', 'POST')).filter((entry) => entry.path === '/api/mail/sync')
                return list.length ? list : null
            })
            record(
                `flows-${id}`,
                'account-context-sync',
                JSON.stringify(syncs?.at(-1)?.body ?? {}).includes('12'),
                JSON.stringify(syncs?.map((entry) => entry.body)),
            )

            const before = (await requestsFor(context, '/api/mail/sync', 'POST')).filter((entry) => entry.path === '/api/mail/sync').length
            await page.getByRole('button', { name: '모든 계정 동기화' }).click()
            await page.waitForTimeout(1200)
            const allSyncs = (await requestsFor(context, '/api/mail/sync', 'POST')).filter((entry) => entry.path === '/api/mail/sync')
            record(
                `flows-${id}`,
                'sync-all',
                allSyncs.length - before >= 3,
                allSyncs
                    .slice(before)
                    .map((entry) => JSON.stringify(entry.body))
                    .join(' '),
            )

            await page
                .getByRole('button', { name: /계정 전환/ })
                .first()
                .click()
            await page.getByRole('menuitem', { name: '계정 추가' }).click()
            await page.waitForURL(/\/mail\/settings/, { timeout: 10000 }).catch(() => {})
            record(`flows-${id}`, 'switcher-add-account', /\/mail\/settings/.test(page.url()), page.url())
        })
        await withPage({ width: 380, theme: 'dark', path: '/ko/mail?accountId=11' }, async ({ page, context, id }) => {
            await page.getByRole('button', { name: '사용자 메뉴' }).click()
            await page.getByRole('menuitem', { name: '테마' }).click()
            await page.waitForTimeout(300)
            await page.getByRole('menuitemradio', { name: '라이트 모드' }).click()
            await page.waitForTimeout(300)
            const theme = await page.evaluate(() => document.documentElement.dataset.theme)
            record(`flows-${id}`, 'mobile-user-menu-theme', theme === 'light', `theme=${theme}`)
            await page.getByRole('button', { name: '사용자 메뉴' }).click()
            await page.getByRole('menuitem', { name: '전체 동기화' }).click()
            await page.waitForTimeout(1200)
            const syncs = (await requestsFor(context, '/api/mail/sync', 'POST')).filter((entry) => entry.path === '/api/mail/sync')
            record(`flows-${id}`, 'mobile-user-menu-sync-all', syncs.length >= 3, `syncs=${syncs.length}`)
            await page.getByRole('button', { name: '사용자 메뉴' }).click()
            await page.getByRole('menuitem', { name: '설정' }).click()
            await page.waitForURL(/\/mail\/settings/, { timeout: 10000 }).catch(() => {})
            record(`flows-${id}`, 'user-menu-settings', /\/mail\/settings/.test(page.url()), page.url())
        })
    },

    virtualScroll: async () => {
        await withPage({ width: 1280, theme: 'dark', path: '/ko/mail?accountId=11' }, async ({ page, id }) => {
            const thumbOpacity = () =>
                page.evaluate(() => {
                    const thumb = document.querySelector('aside[data-slot=sidebar] [aria-hidden=true].pointer-events-none > div')
                    return thumb ? Number(getComputedStyle(thumb).opacity) : null
                })
            await page.waitForTimeout(300)
            const initial = await thumbOpacity()
            record(`vscroll-${id}`, 'thumb-hidden-before-scroll', initial === 0 || initial === null, `opacity=${initial} (null = not rendered)`)
            const box = await page.locator('aside[data-slot=sidebar] .scrollbar-none').boundingBox()
            await page.mouse.move(box.x + 100, box.y + 200)
            await page.mouse.wheel(0, 200)
            await page.waitForTimeout(300)
            const scrolled = await thumbOpacity()
            record(`vscroll-${id}`, 'thumb-shown-on-scroll', scrolled === 1, `opacity=${scrolled}`)
            await shot(page, 'vscroll-scrolled-1280-dark', { clip: { x: 0, y: 0, width: 320, height: 800 } })
            await page.waitForTimeout(1500)
            const later = await thumbOpacity()
            record(`vscroll-${id}`, 'thumb-hides-after-idle', later === 0, `opacity=${later}`)
            const listThumb = await page.evaluate(() =>
                [...document.querySelectorAll('main [aria-hidden=true].pointer-events-none > div')].map(
                    (element) => getComputedStyle(element).opacity,
                ),
            )
            record(
                `vscroll-${id}`,
                'list-thumb-hidden-on-load',
                listThumb.every((opacity) => opacity === '0'),
                `list thumbs=${listThumb.join(',')}`,
            )
        })
    },

    reorderKeyboard: async () => {
        for (const theme of THEMES) {
            await withPage({ width: 1280, theme, path: '/ko/mail?accountId=11' }, async ({ page, context, id }) => {
                await page.getByRole('button', { name: '계정 순서 편집' }).click()
                await page.waitForSelector('[aria-label$="순서 변경"]', { timeout: 10000 })
                const handles = await page.locator('[aria-label$="순서 변경"]').count()
                record(`reorder-kb-${id}`, 'handles-shown', handles === 3, `handles=${handles}`)
                await shot(page, `reorder-mode-1280-${theme}`)
                const handle = page.getByRole('button', { name: '개인 Gmail 순서 변경' })
                await handle.focus()
                await page.keyboard.press('ArrowDown')
                const requests = await waitFor(async () => {
                    const list = await orderRequests(context)
                    return list.length ? list : null
                })
                record(`reorder-kb-${id}`, 'arrow-down-put', JSON.stringify(requests?.[0]?.ids) === '[12,11,13]', JSON.stringify(requests))
                await page.waitForTimeout(500)
                const names = await sidebarAccountNames(page)
                record(
                    `reorder-kb-${id}`,
                    'arrow-down-sidebar-order',
                    names.join(',') === 'me@naver.example,me@gmail.example,me@very-long-company-domain-name.example',
                    names.join(','),
                )
                const focusedLabel = await page.evaluate(() => document.activeElement?.getAttribute('aria-label'))
                record(`reorder-kb-${id}`, 'focus-stays-on-moved-handle', focusedLabel === '개인 Gmail 순서 변경', `focused=${focusedLabel}`)
                const live = await page.evaluate(() =>
                    [...document.querySelectorAll('[aria-live=polite]')]
                        .map((element) => element.textContent)
                        .filter(Boolean)
                        .join(' | '),
                )
                record(`reorder-kb-${id}`, 'live-announcement', /2번째로 이동/.test(live), live.slice(0, 120))
                await page.keyboard.press('ArrowUp')
                await waitFor(async () => ((await orderRequests(context)).length >= 2 ? true : null))
                const second = await orderRequests(context)
                record(`reorder-kb-${id}`, 'arrow-up-put', JSON.stringify(second[1]?.ids) === '[11,12,13]', JSON.stringify(second))
                await page.keyboard.press('ArrowUp')
                await page.waitForTimeout(500)
                const third = await orderRequests(context)
                record(`reorder-kb-${id}`, 'arrow-up-at-top-noop', third.length === 2, `requests=${third.length}`)
            })
        }
    },

    reorderDrag: async () => {
        for (const theme of THEMES) {
            await withPage({ width: 1280, theme, path: '/ko/mail?accountId=11' }, async ({ page, context, id }) => {
                await page.getByRole('button', { name: '계정 순서 편집' }).click()
                await page.waitForSelector('[aria-label$="순서 변경"]', { timeout: 10000 })
                const source = await page.getByRole('button', { name: /me@very-long.* 순서 변경/ }).boundingBox()
                const target = await page.getByRole('button', { name: '개인 Gmail 순서 변경' }).boundingBox()
                await page.mouse.move(source.x + source.width / 2, source.y + source.height / 2)
                await page.mouse.down()
                await page.mouse.move(source.x + source.width / 2, source.y + source.height / 2 - 8, { steps: 4 })
                await page.mouse.move(target.x + target.width / 2, target.y + 4, { steps: 12 })
                await page.waitForTimeout(250)
                await shot(page, `reorder-dragging-1280-${theme}`, { clip: { x: 0, y: 40, width: 320, height: 200 } })
                await page.mouse.up()
                const requests = await waitFor(async () => {
                    const list = await orderRequests(context)
                    return list.length ? list : null
                })
                record(`reorder-drag-${id}`, 'mouse-drag-put', JSON.stringify(requests?.[0]?.ids) === '[13,11,12]', JSON.stringify(requests))
                await page.waitForTimeout(600)
                const names = await sidebarAccountNames(page)
                record(`reorder-drag-${id}`, 'mouse-drag-sidebar-order', names[0] === 'me@very-long-company-domain-name.example', names.join(','))
                await page
                    .getByRole('button', { name: /계정 전환/ })
                    .first()
                    .click()
                await page.waitForTimeout(300)
                const switcherOrder = await page.evaluate(() =>
                    [...document.querySelectorAll('[data-slot=dropdown-menu-content] [role=menuitemradio]')].map((item) =>
                        item.getAttribute('title'),
                    ),
                )
                record(
                    `reorder-drag-${id}`,
                    'header-switcher-follows',
                    switcherOrder[0]?.startsWith('me@very-long') ?? false,
                    switcherOrder.join(','),
                )
                await page.keyboard.press('Escape')
                const label = await switcherLabel(page)
                record(`reorder-drag-${id}`, 'current-account-kept', label === '개인 Gmail', `switcher=${label}`)
                await page.goto(`${BASE}/ko/mail/settings`, { waitUntil: 'domcontentloaded' })
                await settle(page, 900)
                const settingsOrder = await page.evaluate(() =>
                    [...document.querySelectorAll('main li')]
                        .map((item) => ['me@very-long', 'me@gmail.example', 'me@naver.example'].find((email) => item.textContent.includes(email)))
                        .filter(Boolean),
                )
                record(`reorder-drag-${id}`, 'settings-follows', settingsOrder[0] === 'me@very-long', settingsOrder.join(','))
            })
        }
    },

    reorderContextMenu: async () => {
        await withPage({ width: 1280, theme: 'light', path: '/ko/mail?accountId=11' }, async ({ page, context, id }) => {
            await page.locator('aside[data-slot=sidebar] section[aria-label="me@gmail.example"] button[aria-expanded]').click({ button: 'right' })
            await page.waitForTimeout(350)
            const surfaces = await openSurfaceRect(page)
            const upDisabled = await page.getByRole('menuitem', { name: '위로 이동' }).getAttribute('aria-disabled')
            record(`reorder-ctx-${id}`, 'first-move-up-disabled', upDisabled === 'true', `aria-disabled=${upDisabled} surfaces=${surfaces.length}`)
            await shot(page, 'context-menu-1280-light')
            await page.getByRole('menuitem', { name: '아래로 이동' }).click()
            const requests = await waitFor(async () => {
                const list = await orderRequests(context)
                return list.length ? list : null
            })
            record(`reorder-ctx-${id}`, 'context-move-down-put', JSON.stringify(requests?.[0]?.ids) === '[12,11,13]', JSON.stringify(requests))
            await page.waitForTimeout(500)
            await page.locator('aside[data-slot=sidebar] section[aria-label="me@gmail.example"] button[aria-expanded]').click({ button: 'right' })
            await page.waitForTimeout(300)
            await page.getByRole('menuitem', { name: '위로 이동' }).click()
            await waitFor(async () => ((await orderRequests(context)).length >= 2 ? true : null))
            const all = await orderRequests(context)
            record(`reorder-ctx-${id}`, 'context-move-up-put', JSON.stringify(all[1]?.ids) === '[11,12,13]', JSON.stringify(all))
        })
    },

    reorderFailure: async () => {
        await withPage(
            { width: 1280, theme: 'dark', path: '/ko/mail?accountId=11', cookies: { mock_fail: 'order' } },
            async ({ page, context, id }) => {
                await page.getByRole('button', { name: '계정 순서 편집' }).click()
                await page.waitForSelector('[aria-label$="순서 변경"]', { timeout: 10000 })
                await page.getByRole('button', { name: '개인 Gmail 순서 변경' }).focus()
                await page.keyboard.press('ArrowDown')
                await waitFor(async () => ((await orderRequests(context)).length ? true : null))
                const toast = await waitFor(async () => (await page.locator('[data-sonner-toast]').count()) > 0, { timeout: 6000 })
                await page.waitForTimeout(700)
                const names = await sidebarAccountNames(page)
                const toastText = await page
                    .locator('[data-sonner-toast]')
                    .first()
                    .textContent()
                    .catch(() => null)
                const requests = await orderRequests(context)
                record(`reorder-fail-${id}`, 'failure-put-500', requests[0]?.status === 500, JSON.stringify(requests))
                record(`reorder-fail-${id}`, 'failure-reverts-order', names[0] === 'me@gmail.example', names.join(','))
                record(`reorder-fail-${id}`, 'failure-error-toast', !!toast, `toast=${toastText}`)
                await shot(page, 'reorder-failure-1280-dark')
            },
        )
    },

    reorderKeepsCurrentAccount: async () => {
        for (const path of ['/ko/mail', '/ko/mail?folderId=1103']) {
            await withPage({ width: 1280, theme: 'light', path }, async ({ page, context }) => {
                const beforeLabel = await switcherLabel(page)
                const beforeActive = await page.evaluate(() =>
                    document.querySelector('aside[data-slot=sidebar] [aria-current=page]')?.textContent?.trim(),
                )
                await page.getByRole('button', { name: '계정 순서 편집' }).click()
                await page.waitForSelector('[aria-label$="순서 변경"]', { timeout: 10000 })
                await page.getByRole('button', { name: '네이버 메일 순서 변경' }).focus()
                await page.keyboard.press('ArrowUp')
                await waitFor(async () => ((await orderRequests(context)).length ? true : null))
                await page.waitForTimeout(1200)
                const afterLabel = await switcherLabel(page)
                const listRequests = (await requestsFor(context, '/api/mail/messages', 'GET')).map((entry) => entry.search)
                const lastList = listRequests.at(-1) ?? ''
                record(
                    `reorder-keep-${path}`,
                    'header-account-unchanged',
                    beforeLabel === '개인 Gmail' && afterLabel === '개인 Gmail',
                    `before=${beforeLabel} after=${afterLabel}`,
                )
                record(`reorder-keep-${path}`, 'list-still-account-11', !/accountId=12/.test(lastList), `last list query=${lastList}`)
                const historical = (await requestsFor(context, '/api/mail/sync/historical', 'POST')).map((entry) => entry.path)
                record(`reorder-keep-${path}`, 'no-unexpected-historical-sync', historical.length === 0, historical.join(','))
                await page.getByRole('button', { name: '계정 순서 편집' }).click()
                await page.waitForTimeout(400)
                const afterActive = await page.evaluate(() =>
                    document.querySelector('aside[data-slot=sidebar] [aria-current=page]')?.closest('section')?.getAttribute('aria-label'),
                )
                record(
                    `reorder-keep-${path}`,
                    'active-folder-still-gmail',
                    afterActive === 'me@gmail.example',
                    `activeSection=${afterActive} beforeActive=${beforeActive}`,
                )
                await shot(page, `reorder-keep-${path === '/ko/mail' ? 'root' : 'folder'}-1280-light`)
                await page.reload({ waitUntil: 'domcontentloaded' })
                await page.waitForSelector(LIST_ROW, { timeout: 20000 })
                await settle(page, 600)
                const reloadLabel = await switcherLabel(page)
                record(
                    `reorder-keep-${path}`,
                    'fresh-entry-uses-first-account',
                    reloadLabel === '네이버 메일' || new URL(page.url()).searchParams.has('accountId'),
                    `reload switcher=${reloadLabel} url=${new URL(page.url()).search}`,
                )
            })
        }
        await withPage({ width: 1280, theme: 'dark', path: '/ko/mail' }, async ({ page, id }) => {
            const label = await switcherLabel(page)
            const url = new URL(page.url())
            record(`fresh-${id}`, 'fresh-entry-first-account', label === '개인 Gmail', `switcher=${label} url=${url.search}`)
            await page
                .getByRole('button', { name: /계정 전환/ })
                .first()
                .click()
            await page.getByRole('menuitemradio', { name: '네이버 메일' }).click()
            await page.waitForTimeout(800)
            const switched = await switcherLabel(page)
            record(`fresh-${id}`, 'explicit-switch-works', switched === '네이버 메일', `switcher=${switched} url=${new URL(page.url()).search}`)
            await page.goBack()
            await page.waitForTimeout(800)
            const back = await switcherLabel(page)
            record(`fresh-${id}`, 'back-returns-to-default', back === '개인 Gmail', `switcher=${back} url=${new URL(page.url()).search}`)
        })
    },

    noAccounts: async () => {
        for (const width of [380, 1280]) {
            await withPage({ width, theme: 'light', cookies: { mock_accounts: '0' }, ready: 'main' }, async ({ page, id }) => {
                await settle(page, 600)
                const compose = page.getByRole('button', { name: '새 메일' }).first()
                const disabled = await compose.isDisabled()
                await compose.click({ force: true }).catch(() => {})
                await page.waitForTimeout(500)
                const dialogs = await page.locator('[role=dialog]').count()
                record(`no-accounts-${id}`, 'compose-not-dead', disabled || dialogs > 0, `disabled=${disabled} dialogs=${dialogs}`)
                if (dialogs) await page.keyboard.press('Escape')
                const syncAll = page.getByRole('button', { name: '모든 계정 동기화' })
                if (width >= 768) {
                    const syncDisabled = await syncAll.isDisabled()
                    record(`no-accounts-${id}`, 'sync-all-not-dead', syncDisabled, `disabled=${syncDisabled}`)
                }
                const detailCompose = page.locator('main').getByRole('button', { name: /새 메일 작성/ })
                const detailCount = await detailCompose.count()
                record(
                    `no-accounts-${id}`,
                    'detail-compose-hidden-or-works',
                    detailCount === 0 || (await detailCompose.first().isDisabled()),
                    `count=${detailCount}`,
                )
                if (width >= 1024) {
                    const switcher = await page.evaluate((selector) => {
                        const header = document.querySelector(selector)
                        const cell = [...header.firstElementChild.children].find((child) => child.getBoundingClientRect().width > 0)
                        return { width: cell.getBoundingClientRect().width, text: cell.textContent.trim(), hidden: cell.getAttribute('aria-hidden') }
                    }, HEADER)
                    record(`no-accounts-${id}`, 'switcher-cell', null, JSON.stringify(switcher))
                }
                await shot(page, `no-accounts-${width}-light`)
            })
        }
    },

    panels: async () => {
        await withPage(
            { width: 1280, theme: 'dark', path: '/ko/mail?accountId=11&messageId=1005', ready: 'section[aria-label="메일 상세"] pre' },
            async ({ page, id }) => {
                const listWidth = () =>
                    page.evaluate(
                        () => document.querySelector('[data-panel][id="mail-list-panel"], #mail-list-panel')?.getBoundingClientRect().width ?? null,
                    )
                const before = await listWidth()
                const handle = await page.locator('[data-slot=resizable-handle]').first().boundingBox()
                await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2)
                await page.mouse.down()
                await page.mouse.move(handle.x + 120, handle.y + handle.height / 2, { steps: 10 })
                await page.mouse.up()
                await page.waitForTimeout(400)
                const after = await listWidth()
                record(`panels-${id}`, 'list-handle-drag', after - before > 60, `before=${before?.toFixed(0)} after=${after?.toFixed(0)}`)
                const stored = await page.evaluate(() =>
                    Object.keys(localStorage).filter((key) => key.includes('mail-panels') || key.includes('mail-shell-panels')),
                )
                await page.reload({ waitUntil: 'domcontentloaded' })
                await page.waitForSelector('section[aria-label="메일 상세"] pre', { timeout: 20000 })
                await settle(page, 600)
                const reloaded = await listWidth()
                record(
                    `panels-${id}`,
                    'list-size-persists',
                    Math.abs(reloaded - after) < 3,
                    `reloaded=${reloaded?.toFixed(0)} keys=${stored.join(',')}`,
                )
                await page.getByRole('button', { name: 'AI 어시스턴트' }).first().click()
                await page.waitForTimeout(800)
                const aiWidth = () => page.evaluate(() => document.querySelector('#ai-chat-panel')?.getBoundingClientRect().width ?? null)
                const aiBefore = await aiWidth()
                const aiHandle = await page.locator('[data-slot=resizable-handle]').nth(1).boundingBox()
                await page.mouse.move(aiHandle.x + aiHandle.width / 2, aiHandle.y + 300)
                await page.mouse.down()
                await page.mouse.move(aiHandle.x - 100, aiHandle.y + 300, { steps: 10 })
                await page.mouse.up()
                await page.waitForTimeout(400)
                const aiAfter = await aiWidth()
                record(`panels-${id}`, 'ai-handle-drag', aiAfter - aiBefore > 50, `before=${aiBefore?.toFixed(0)} after=${aiAfter?.toFixed(0)}`)
                await shot(page, 'panels-ai-open-1280-dark')
                await page.getByRole('button', { name: 'AI 어시스턴트' }).first().click()
                await page.waitForTimeout(600)
                const aiClosed = await aiWidth()
                record(`panels-${id}`, 'ai-close', (aiClosed ?? 0) < 1, `closed width=${aiClosed}`)
                await page.reload({ waitUntil: 'domcontentloaded' })
                await page.waitForSelector('section[aria-label="메일 상세"] pre', { timeout: 20000 })
                await settle(page, 600)
                await page.getByRole('button', { name: 'AI 어시스턴트' }).first().click()
                await page.waitForTimeout(800)
                const aiReloaded = await aiWidth()
                record(
                    `panels-${id}`,
                    'ai-size-persists',
                    Math.abs(aiReloaded - aiAfter) < 3,
                    `reloaded=${aiReloaded?.toFixed(0)} expected=${aiAfter?.toFixed(0)}`,
                )
            },
        )
        for (const mode of ['bottom', 'list']) {
            await withPage({ width: 1280, theme: 'light', path: '/ko/mail?accountId=11' }, async ({ page, id }) => {
                await page.getByRole('button', { name: '레이아웃' }).click()
                await page.getByRole('menuitemradio', { name: mode === 'bottom' ? '아래쪽 분할' : '목록만' }).click()
                await page.waitForTimeout(600)
                const info = await page.evaluate(() => ({
                    stored: localStorage.getItem('mail-view-mode'),
                    orientation:
                        document.querySelector('#mail-panels, [data-group][id="mail-panels"]')?.getAttribute('aria-orientation') ??
                        document.querySelector('[data-slot=resizable-panel-group]:not([id=mail-shell-panels])')?.getAttribute('aria-orientation'),
                    groups: document.querySelectorAll('[data-slot=resizable-panel-group]').length,
                }))
                const isOk = mode === 'bottom' ? info.stored === 'bottom' && info.groups === 2 : info.stored === 'list' && info.groups === 0
                record(`view-${mode}-${id}`, 'view-mode-switch', isOk, JSON.stringify(info))
                await shot(page, `view-${mode}-1280-light`)
            })
        }
        for (const width of [1024, 1279]) {
            await withPage(
                { width, theme: 'dark', path: '/ko/mail?accountId=11&messageId=1005', ready: 'section[aria-label="메일 상세"] pre' },
                async ({ page }) => {
                    await page.getByRole('button', { name: 'AI 어시스턴트' }).first().click()
                    await page.waitForTimeout(800)
                    const sizes = await page.evaluate(() => {
                        const width = (selector) => document.querySelector(selector)?.getBoundingClientRect().width ?? 0
                        return {
                            main: width('main'),
                            content: width('#mail-content-panel'),
                            list: width('#mail-list-panel'),
                            detail: width('#mail-detail-panel'),
                            ai: width('#ai-chat-panel'),
                        }
                    })
                    record(
                        `narrow-${width}`,
                        'list-min-45pct',
                        sizes.list / sizes.content >= 0.449,
                        JSON.stringify(Object.fromEntries(Object.entries(sizes).map(([key, value]) => [key, Math.round(value)]))),
                    )
                    record(
                        `narrow-${width}`,
                        'content-min-55pct',
                        sizes.content / sizes.main >= 0.549,
                        `content/main=${(sizes.content / sizes.main).toFixed(3)}`,
                    )
                    record(`narrow-${width}`, 'detail-width', null, `detail=${Math.round(sizes.detail)} ai=${Math.round(sizes.ai)}`)
                    await shot(page, `narrow-ai-${width}-dark`)
                },
            )
        }
    },

    logoutOtherTab: async () => {
        await withPage({ width: 1280, theme: 'dark', path: '/ko/mail?accountId=11' }, async ({ page, context }) => {
            await context.route('**/api/auth/sign-out', (route) =>
                route.fulfill({
                    json: { success: true },
                    headers: {
                        'Access-Control-Allow-Origin': BASE,
                        'Access-Control-Allow-Credentials': 'true',
                        'Access-Control-Allow-Headers': 'content-type',
                    },
                }),
            )
            const otherTab = await context.newPage()
            await gotoApp(otherTab, '/ko/mail?accountId=11&messageId=1003', { ready: 'section[aria-label="메일 상세"] iframe', extra: 500 })
            await page.bringToFront()
            await page.getByRole('button', { name: '사용자 메뉴' }).first().click()
            await page.getByRole('menuitem', { name: '로그아웃' }).click()
            const isMoved = await otherTab.waitForURL(/\/ko\/login$/, { timeout: 10000 }).then(
                () => true,
                () => false,
            )
            const leftFrames = await otherTab.locator('iframe').count()
            record('logout-other-tab', 'other-tab-goes-to-login', isMoved && leftFrames === 0, `url=${otherTab.url()} frames=${leftFrames}`)
        })
    },
}

for (const [name, run] of Object.entries(CHECKS)) {
    if (only.length && !only.includes(name)) continue
    const started = Date.now()
    await run()
    console.error(`[${name}] ${((Date.now() - started) / 1000).toFixed(1)}s`)
}
await browser.close()
const lines = results.map((item) => `${item.status} ${item.id} ${item.check}${item.detail ? ` :: ${item.detail}` : ''}`)
const summary = `PASS ${results.filter((item) => item.status === 'PASS').length} FAIL ${results.filter((item) => item.status === 'FAIL').length} INFO ${results.filter((item) => item.status === 'INFO').length}`
writeFileSync(join(OUTPUT, `checks-shell-${TAG}-lines.txt`), `${lines.join('\n')}\n${summary}\n`)
writeFileSync(join(OUTPUT, `checks-shell-${TAG}-shots.txt`), `${shotPaths.join('\n')}\n`)
console.log(lines.join('\n'))
console.log(summary)
process.exitCode = results.some((item) => item.status === 'FAIL') ? 1 : 0
