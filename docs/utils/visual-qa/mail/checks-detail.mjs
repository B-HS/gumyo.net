import {
    attachConsole,
    BASE,
    consoleErrors,
    contextOptionsFor,
    createRecorder,
    launch,
    MOCK,
    openContext,
    openScreen,
    SHOTS,
    waitForApp,
    WIDTHS,
    THEMES,
    isDesktop,
} from './lib.mjs'
import { screenByName } from './screens.mjs'

const argv = process.argv.slice(2)
const flag = (name) => {
    const index = argv.indexOf(name)
    return index >= 0 ? argv[index + 1] : undefined
}
const flagNames = new Set(['--widths', '--themes', '--tag'])
const only = argv.filter((arg, index) => !arg.startsWith('--') && !flagNames.has(argv[index - 1]))
const widthsArg = flag('--widths')?.split(',').map(Number)
const themesArg = flag('--themes')?.split(',')
const TAG = flag('--tag') ?? 'run'
const widthsFor = (list) => (widthsArg ? list.filter((width) => widthsArg.includes(width)) : list)
const themesFor = (list = THEMES) => (themesArg ? list.filter((theme) => themesArg.includes(theme)) : list)

const browser = await launch()
const { results, record } = createRecorder()
const shots = []

const DETAIL = 'section[aria-label="메일 상세"]'
const DETAIL_BAR = `${DETAIL} > .h-sub-bar`
const DIALOG = '[data-slot=dialog-content]'

const shot = async (page, name, target) => {
    const path = `${SHOTS}detail-${TAG}-${name}.png`
    if (target) await page.locator(target).first().screenshot({ path })
    else await page.screenshot({ path })
    shots.push(path)
    return path
}

const runContext = async ({ id, screen, path, width, theme, coarse = false, cookies = {}, storage, reducedMotion, allowStatus = [] }, run) => {
    const catalog = screen ? screenByName(screen) : null
    const options = catalog
        ? { ...contextOptionsFor(catalog, { width, theme, coarse, extraCookies: cookies }), ...(storage ? { storage } : {}) }
        : { width, theme, coarse, cookies, storage: storage ?? {} }
    const context = await openContext(browser, { ...options, ...(reducedMotion ? { reducedMotion } : {}) })
    const page = await context.newPage()
    const messages = attachConsole(page, { allowStatus: [...(catalog?.allowStatus ?? []), ...allowStatus] })
    try {
        if (catalog) {
            const opened = await openScreen(page, catalog)
            if (!opened.isReady || opened.prepareError) record(id, 'screen-open', false, opened.prepareError ?? 'not ready')
        } else {
            await page.goto(`${BASE}${path}`, { waitUntil: 'domcontentloaded', timeout: 90000 })
            await waitForApp(page, { ready: 'main', extra: 600 })
        }
        await run({ page, context })
    } catch (error) {
        record(id, 'exception', false, String(error).split('\n')[0].slice(0, 300))
    } finally {
        const errors = consoleErrors(messages)
        record(
            id,
            'console-errors',
            errors.length === 0,
            errors
                .map((item) => item.text)
                .join(' || ')
                .slice(0, 300),
        )
        await context.close()
    }
}

const mockRequestsFor = async (scope, path = '') => {
    const response = await fetch(`${MOCK}/__mock/requests?scope=${scope}${path ? `&path=${encodeURIComponent(path)}` : ''}`)
    const body = await response.json()
    return body.requests ?? body.data ?? body
}

const colorTools = `
const __canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
const rgbaOf = (color) => {
    __canvas.clearRect(0, 0, 1, 1)
    __canvas.fillStyle = 'rgba(0,0,0,0)'
    __canvas.fillStyle = color
    __canvas.fillRect(0, 0, 1, 1)
    const [r, g, b, a] = __canvas.getImageData(0, 0, 1, 1).data
    return { r, g, b, a: a / 255 }
}
const channel = (value) => {
    const v = value / 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
}
const luminance = ({ r, g, b }) => 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
const contrast = (a, b) => {
    const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x)
    return (high + 0.05) / (low + 0.05)
}
const blend = (top, bottom) => ({ r: top.r * top.a + bottom.r * (1 - top.a), g: top.g * top.a + bottom.g * (1 - top.a), b: top.b * top.a + bottom.b * (1 - top.a), a: 1 })
const tokenColor = (token) => {
    const probe = document.createElement('span')
    probe.style.color = 'var(' + token + ')'
    document.body.appendChild(probe)
    const value = getComputedStyle(probe).color
    probe.remove()
    return value
}
`

const iframeAudit = (page) =>
    page.evaluate(
        ({ detail, tools }) => {
            const fn = new Function(`${tools}
                const section = document.querySelector(${JSON.stringify(detail)})
                const iframes = [...(section?.querySelectorAll('iframe') ?? [])]
                const opaqueBackgroundIn = (start) => {
                    let el = start
                    while (el) {
                        const bg = rgbaOf(getComputedStyle(el).backgroundColor)
                        if (bg.a > 0.5) return bg
                        el = el.parentElement
                    }
                    return null
                }
                const foreground = rgbaOf(tokenColor('--sp-foreground'))
                return iframes.map((iframe) => {
                    const doc = iframe.contentDocument
                    if (!doc?.body) return { ok: false }
                    const panelBg = opaqueBackgroundIn(iframe.parentElement) ?? { r: 0, g: 0, b: 0, a: 1 }
                    const bodyStyle = doc.defaultView.getComputedStyle(doc.body)
                    const bodyBg = rgbaOf(bodyStyle.backgroundColor)
                    const bodyColor = rgbaOf(bodyStyle.color)
                    const effectiveBg = (el) => {
                        const layers = []
                        let current = el
                        while (current && current.nodeType === 1) {
                            const bg = rgbaOf(doc.defaultView.getComputedStyle(current).backgroundColor)
                            if (bg.a > 0) layers.push(bg)
                            if (bg.a >= 0.99) break
                            current = current.parentElement
                        }
                        let result = layers.length && layers[layers.length - 1].a >= 0.99 ? layers.pop() : panelBg
                        while (layers.length) result = blend(layers.pop(), result)
                        return result
                    }
                    const texts = []
                    for (const el of doc.body.querySelectorAll('*')) {
                        const hasText = [...el.childNodes].some((node) => node.nodeType === 3 && node.textContent.trim())
                        if (!hasText) continue
                        const rect = el.getBoundingClientRect()
                        if (rect.width === 0 || rect.height === 0) continue
                        const style = doc.defaultView.getComputedStyle(el)
                        if (style.visibility === 'hidden') continue
                        const color = rgbaOf(style.color)
                        const bg = effectiveBg(el)
                        texts.push({ tag: el.tagName.toLowerCase(), text: el.textContent.trim().slice(0, 28), ratio: contrast(blend(color, bg), bg) })
                    }
                    texts.sort((a, b) => a.ratio - b.ratio)
                    const wrapper = iframe.parentElement
                    const inlineImages = [...doc.querySelectorAll('img')].map((img) => ({ src: (img.getAttribute('src') ?? '').slice(0, 20), cid: img.getAttribute('data-cid-src'), ok: img.complete && img.naturalWidth > 0 }))
                    return {
                        ok: true,
                        bodyTransparent: bodyBg.a === 0,
                        bodyColorMatchesForeground: Math.abs(bodyColor.r - foreground.r) <= 2 && Math.abs(bodyColor.g - foreground.g) <= 2 && Math.abs(bodyColor.b - foreground.b) <= 2,
                        bodyColor: bodyStyle.color,
                        foreground: [foreground.r, foreground.g, foreground.b].join(','),
                        minContrast: texts[0]?.ratio ?? null,
                        lowContrast: texts.filter((item) => item.ratio < 4.5).slice(0, 6).map((item) => item.tag + ' "' + item.text + '" ' + item.ratio.toFixed(2)),
                        textCount: texts.length,
                        iframeWidth: iframe.getBoundingClientRect().width,
                        iframeHeight: iframe.getBoundingClientRect().height,
                        wrapperScrollable: wrapper.scrollWidth - wrapper.clientWidth,
                        inlineImages,
                    }
                })
            `)
            return fn()
        },
        { detail: DETAIL, tools: colorTools },
    )

const subBarCells = (page) =>
    page.evaluate((selector) => {
        const bar = document.querySelector(selector)
        if (!bar) return null
        const barRect = bar.getBoundingClientRect()
        const cells = [...bar.querySelectorAll('button')].filter((button) => button.getBoundingClientRect().width > 0)
        return {
            barHeight: barRect.height,
            barRight: barRect.right,
            barWidth: barRect.width,
            barScroll: bar.scrollWidth - bar.clientWidth,
            viewport: document.documentElement.clientWidth,
            cells: cells.map((button) => {
                const rect = button.getBoundingClientRect()
                return {
                    label: button.getAttribute('aria-label') ?? button.textContent.trim(),
                    top: rect.top,
                    height: rect.height,
                    left: rect.left,
                    right: rect.right,
                    width: rect.width,
                }
            }),
        }
    }, DETAIL_BAR)

const senderClipping = (page) =>
    page.evaluate((selector) => {
        const nodes = [...document.querySelectorAll(`${selector} span.text-sm.font-medium.truncate`)]
        return nodes
            .filter((node) => node.getBoundingClientRect().width > 0)
            .map((node) => {
                const email = node.nextElementSibling
                return {
                    name: node.textContent,
                    nameClipped: node.scrollWidth > node.clientWidth + 1,
                    email: email?.textContent ?? '',
                    emailClipped: email ? email.scrollWidth > email.clientWidth + 1 : false,
                }
            })
    }, DETAIL)

const CHECKS = {
    detailEmpty: async () => {
        for (const width of widthsFor([1024, 1280, 1920]))
            for (const theme of themesFor()) {
                const id = `detail-empty-${width}-${theme}`
                await runContext({ id, screen: 'mail', width, theme }, async ({ page }) => {
                    const info = await page.evaluate(
                        ({ detail, bar }) => {
                            const section = document.querySelector(detail)
                            const barEl = document.querySelector(bar)
                            const empty = section?.querySelector(':is([data-slot=empty], [data-slot=empty-state])')
                            return {
                                hasSection: !!section,
                                barHeight: barEl?.getBoundingClientRect().height ?? null,
                                barBorder: barEl ? getComputedStyle(barEl).borderBottomWidth : null,
                                barButtons: barEl?.querySelectorAll('button').length ?? null,
                                emptyText: empty?.textContent?.trim().slice(0, 60) ?? null,
                                emptyButton: empty?.querySelector('button')?.textContent?.trim() ?? null,
                            }
                        },
                        { detail: DETAIL, bar: DETAIL_BAR },
                    )
                    record(id, 'empty sub bar 40px, no cells', info.barHeight === 40 && info.barButtons === 0, JSON.stringify(info))
                    record(id, 'empty state with one action', !!info.emptyText && !!info.emptyButton, `${info.emptyText} / ${info.emptyButton}`)
                    if (width === 1280) await shot(page, `empty-${width}-${theme}`, DETAIL)
                    if (width === 1280 && theme === 'dark') {
                        await page.locator(`${DETAIL} :is([data-slot=empty], [data-slot=empty-state]) button`).first().click()
                        const opened = await page
                            .waitForSelector(DIALOG, { timeout: 8000 })
                            .then(() => true)
                            .catch(() => false)
                        record(id, 'empty action opens compose dialog', opened)
                    }
                })
            }
    },

    singleMessage: async () => {
        for (const width of widthsFor(WIDTHS))
            for (const theme of themesFor()) {
                const id = `single-${width}-${theme}`
                await runContext({ id, screen: 'mail-selected', width, theme }, async ({ page }) => {
                    await page.waitForTimeout(800)
                    const bar = await subBarCells(page)
                    const tops = new Set(bar.cells.map((cell) => Math.round(cell.top)))
                    const allFull = bar.cells.every((cell) => Math.abs(cell.height - (bar.barHeight - 1)) <= 0.5)
                    const inside = bar.cells.every((cell) => cell.right <= bar.viewport + 0.5)
                    const expected = isDesktop(width) ? 5 : 6
                    record(
                        id,
                        `sub bar 40px, ${expected} cells fill it in one row inside viewport`,
                        bar.barHeight === 40 && tops.size === 1 && allFull && inside && bar.cells.length === expected && bar.barScroll <= 0,
                        `bar=${bar.barHeight} cells=${bar.cells.map((cell) => `${cell.label}:${cell.width.toFixed(0)}x${cell.height}`).join(' ')} scroll=${bar.barScroll}`,
                    )
                    if (!isDesktop(width)) record(id, 'back cell first', bar.cells[0]?.label === '뒤로가기', bar.cells[0]?.label)
                    const senders = await senderClipping(page)
                    const clipped = senders.filter((sender) => sender.nameClipped)
                    record(
                        id,
                        'sender name not truncated before email',
                        clipped.length === 0,
                        senders
                            .map(
                                (sender) =>
                                    `${sender.name}${sender.nameClipped ? '(clipped)' : ''} | ${sender.email}${sender.emailClipped ? '(clipped)' : ''}`,
                            )
                            .join('; '),
                    )
                    const [frame] = await iframeAudit(page)
                    record(id, 'iframe body transparent', frame?.bodyTransparent === true)
                    record(
                        id,
                        'iframe body color = --sp-foreground',
                        frame?.bodyColorMatchesForeground === true,
                        `${frame?.bodyColor} vs ${frame?.foreground}`,
                    )
                    record(
                        id,
                        'iframe text contrast >= 4.5',
                        (frame?.minContrast ?? 0) >= 4.5,
                        `min=${frame?.minContrast?.toFixed(2)} ${frame?.lowContrast?.join('; ')}`,
                    )
                    const cidImages = frame?.inlineImages?.filter((img) => img.src.startsWith('blob:')) ?? []
                    record(
                        id,
                        'cid inline image loaded as blob',
                        cidImages.length >= 1 && cidImages.every((img) => img.ok),
                        JSON.stringify(frame?.inlineImages),
                    )
                    const chips = await page.evaluate(
                        (detail) => [...document.querySelectorAll(`${detail} ul li`)].map((li) => li.getBoundingClientRect().height),
                        DETAIL,
                    )
                    record(id, 'attachment chips 32px', chips.length === 3 && chips.every((height) => height === 32), chips.join(','))
                    if ([380, 1280].includes(width)) await shot(page, `single-${width}-${theme}`, DETAIL)
                })
            }
    },

    themeSwitch: async () => {
        for (const [screen, start] of [
            ['mail-selected', 'dark'],
            ['detail-wide', 'dark'],
            ['detail-wide', 'light'],
        ]) {
            const id = `theme-switch-${screen}-${start}`
            await runContext({ id, screen, width: 1280, theme: start }, async ({ page }) => {
                const target = start === 'dark' ? 'light' : 'dark'
                for (let step = 0; step < 3; step += 1) {
                    const current = await page.evaluate(() => document.documentElement.dataset.theme)
                    if (current === target) break
                    await page.locator('header button[aria-label^="테마:"]').first().click()
                    await page.waitForTimeout(400)
                }
                const now = await page.evaluate(() => document.documentElement.dataset.theme)
                record(id, `theme switched to ${target}`, now === target, now)
                await page.waitForTimeout(300)
                const [frame] = await iframeAudit(page)
                record(
                    id,
                    'iframe body color follows new theme',
                    frame?.bodyColorMatchesForeground === true,
                    `${frame?.bodyColor} vs ${frame?.foreground}`,
                )
                record(
                    id,
                    'iframe text contrast >= 4.5 after switch',
                    (frame?.minContrast ?? 0) >= 4.5,
                    `min=${frame?.minContrast?.toFixed(2)} ${frame?.lowContrast?.join('; ')}`,
                )
                await shot(page, `theme-switch-${screen}-${start}-to-${target}`, DETAIL)
            })
        }
    },

    wideMail: async () => {
        for (const width of widthsFor(WIDTHS))
            for (const theme of themesFor()) {
                const id = `wide-${width}-${theme}`
                await runContext({ id, screen: 'detail-wide', width, theme }, async ({ page }) => {
                    await page.waitForTimeout(600)
                    const [frame] = await iframeAudit(page)
                    const needsScroll =
                        (frame?.iframeWidth ?? 0) > 0 &&
                        (await page.evaluate((detail) => {
                            const w = document.querySelector(`${detail} iframe`).parentElement
                            return w.clientWidth - 32 < 960
                        }, DETAIL))
                    record(
                        id,
                        'wide body scrolls horizontally inside pane',
                        !needsScroll || (frame?.wrapperScrollable ?? 0) > 0,
                        `scrollable=${frame?.wrapperScrollable} iframeW=${frame?.iframeWidth?.toFixed(0)}`,
                    )
                    const scrolled = await page.evaluate((detail) => {
                        const wrapper = document.querySelector(`${detail} iframe`)?.parentElement
                        if (!wrapper) return null
                        wrapper.scrollLeft = 200
                        const value = wrapper.scrollLeft
                        const doc = document.documentElement
                        return { value, docOverflow: doc.scrollWidth - doc.clientWidth }
                    }, DETAIL)
                    record(
                        id,
                        'wrapper scrollLeft moves, document does not overflow',
                        (!needsScroll || scrolled?.value > 0) && scrolled?.docOverflow <= 0,
                        JSON.stringify(scrolled),
                    )
                    record(
                        id,
                        'iframe text contrast >= 4.5',
                        (frame?.minContrast ?? 0) >= 4.5,
                        `min=${frame?.minContrast?.toFixed(2)} ${frame?.lowContrast?.join('; ')}`,
                    )
                    await page.evaluate((detail) => {
                        const wrapper = document.querySelector(`${detail} iframe`)?.parentElement
                        if (wrapper) wrapper.scrollLeft = 0
                    }, DETAIL)
                    const senders = await senderClipping(page)
                    record(
                        id,
                        'sender name not truncated before email',
                        senders.every((sender) => !sender.nameClipped),
                        senders
                            .map(
                                (sender) =>
                                    `${sender.name}${sender.nameClipped ? '(clipped)' : ''} | ${sender.email}${sender.emailClipped ? '(clipped)' : ''}`,
                            )
                            .join('; '),
                    )
                    if ([380, 1024, 1920].includes(width)) await shot(page, `wide-${width}-${theme}`, DETAIL)
                })
            }
    },

    textMail: async () => {
        for (const width of widthsFor([380, 1280]))
            for (const theme of themesFor()) {
                const id = `text-${width}-${theme}`
                await runContext({ id, screen: 'detail-text', width, theme }, async ({ page }) => {
                    const info = await page.evaluate((detail) => {
                        const pre = document.querySelector(`${detail} pre`)
                        const scroller = pre?.closest('.overflow-y-auto')
                        return {
                            preOverflow: pre ? pre.scrollWidth - pre.clientWidth : null,
                            scrollerOverflow: scroller ? scroller.scrollWidth - scroller.clientWidth : null,
                        }
                    }, DETAIL)
                    record(id, 'text body wraps long URL', info.preOverflow <= 0 && info.scrollerOverflow <= 0, JSON.stringify(info))
                    const senders = await senderClipping(page)
                    record(
                        id,
                        'sender name not truncated before email',
                        senders.every((sender) => !sender.nameClipped),
                        senders
                            .map(
                                (sender) =>
                                    `${sender.name}${sender.nameClipped ? '(clipped)' : ''} | ${sender.email}${sender.emailClipped ? '(clipped)' : ''}`,
                            )
                            .join('; '),
                    )
                    if (width === 380) await shot(page, `text-${width}-${theme}`, DETAIL)
                })
            }
    },

    quoteToggle: async () => {
        for (const theme of themesFor()) {
            const id = `quote-1280-${theme}`
            await runContext({ id, screen: 'mail-selected', width: 1280, theme }, async ({ page }) => {
                await page.waitForTimeout(600)
                const frame = page.frameLocator(`${DETAIL} iframe`)
                const before = await page.evaluate((detail) => document.querySelector(`${detail} iframe`).getBoundingClientRect().height, DETAIL)
                const toggle = frame.locator('[data-quote-toggle]')
                record(id, 'quote toggle present, collapsed', (await toggle.getAttribute('aria-expanded')) === 'false')
                await toggle.click()
                await page.waitForTimeout(400)
                const after = await page.evaluate((detail) => document.querySelector(`${detail} iframe`).getBoundingClientRect().height, DETAIL)
                const quoteShown = await frame.locator('.gmail_quote').isVisible()
                record(
                    id,
                    'click expands quote and grows iframe',
                    quoteShown && after > before + 20 && (await toggle.getAttribute('aria-expanded')) === 'true',
                    `height ${before} -> ${after}`,
                )
                const box = await toggle.boundingBox()
                const style = await toggle.evaluate((node) => {
                    const s = getComputedStyle(node)
                    return { radius: s.borderTopLeftRadius, weight: s.fontWeight, lineHeight: s.lineHeight }
                })
                record(id, 'toggle radius 2px, weight 600', style.radius === '2px' && Number(style.weight) === 600, JSON.stringify(style))
                await page.locator(`${DETAIL} iframe`).scrollIntoViewIfNeeded()
                await toggle.scrollIntoViewIfNeeded()
                await shot(page, `quote-open-${theme}`, DETAIL)
                await toggle.focus()
                await page.keyboard.press('Enter')
                await page.waitForTimeout(300)
                record(
                    id,
                    'Enter collapses quote',
                    (await toggle.getAttribute('aria-expanded')) === 'false' && !(await frame.locator('.gmail_quote').isVisible()),
                    JSON.stringify(box),
                )
            })
        }
    },

    attachmentPreview: async () => {
        for (const [width, theme] of [
            [1280, 'dark'],
            [1280, 'light'],
            [380, 'dark'],
        ].filter(([width, theme]) => widthsFor([width]).length && themesFor([theme]).length)) {
            const id = `preview-${width}-${theme}`
            await runContext({ id, screen: 'mail-selected', width, theme }, async ({ page, context }) => {
                await page.locator(`${DETAIL} button[aria-label="미리보기"]`).first().scrollIntoViewIfNeeded()
                await page.locator(`${DETAIL} button[aria-label="미리보기"]`).first().click()
                await page.waitForSelector(`${DIALOG} img`, { timeout: 10000 })
                await page.waitForTimeout(500)
                const info = await page.evaluate((dialog) => {
                    const el = document.querySelector(dialog)
                    const rect = el.getBoundingClientRect()
                    const img = el.querySelector('img')
                    const style = getComputedStyle(el)
                    return {
                        rect: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width },
                        viewport: { w: innerWidth, h: innerHeight },
                        imgOk: img.complete && img.naturalWidth > 0,
                        transform: style.transform,
                        radius: style.borderTopLeftRadius,
                        title: el.querySelector('[data-slot=dialog-title]')?.textContent,
                        footerButton: el.querySelector('[data-slot=dialog-footer] button')?.textContent?.trim(),
                    }
                }, DIALOG)
                const inside = info.rect.left >= 0 && info.rect.top >= 0 && info.rect.right <= info.viewport.w && info.rect.bottom <= info.viewport.h
                const centered = Math.abs(info.rect.left - (info.viewport.w - info.rect.right)) <= 1
                record(
                    id,
                    'preview dialog shows image, inside viewport, centered',
                    info.imgOk && inside && centered && info.radius === '0px',
                    JSON.stringify(info),
                )
                await shot(page, `preview-${width}-${theme}`)
                const before = (await mockRequestsFor(context.qa.scope, '/attachments/')).length
                await page.locator(`${DIALOG} [data-slot=dialog-footer] button`).click()
                await page.waitForTimeout(800)
                const after = (await mockRequestsFor(context.qa.scope, '/attachments/')).length
                record(id, 'download button fetches attachment', after > before, `${before} -> ${after}`)
                await page.locator(`${DIALOG} button[aria-label="닫기"]`).click()
                await page.waitForTimeout(400)
                record(id, 'close cell closes preview', (await page.locator(DIALOG).count()) === 0)
            })
        }
    },

    moreMenu: async () => {
        for (const [width, theme] of [
            [1280, 'dark'],
            [380, 'light'],
        ].filter(([width, theme]) => widthsFor([width]).length && themesFor([theme]).length)) {
            const id = `menu-${width}-${theme}`
            await runContext({ id, screen: 'mail-selected', width, theme }, async ({ page, context }) => {
                await page.locator(`${DETAIL_BAR} button[aria-label="더보기"]`).click()
                await page.waitForSelector('[data-slot=dropdown-menu-content]', { timeout: 5000 })
                await page.getByRole('menuitem', { name: '폴더로 이동' }).click()
                await page.waitForTimeout(400)
                const info = await page.evaluate(() => {
                    const menus = [...document.querySelectorAll('[role=menu]')]
                    return menus.map((menu) => {
                        const rect = menu.getBoundingClientRect()
                        const rows = [...menu.querySelectorAll('[role=menuitem]')].map((item) => item.getBoundingClientRect().height)
                        return {
                            left: rect.left,
                            right: rect.right,
                            top: rect.top,
                            bottom: rect.bottom,
                            rows,
                            vw: innerWidth,
                            vh: innerHeight,
                            texts: [...menu.querySelectorAll('[role=menuitem]')].map((item) => item.textContent.trim()).slice(0, 8),
                        }
                    })
                })
                record(id, 'menu + submenu open', info.length === 2, JSON.stringify(info.map((menu) => menu.texts)))
                record(
                    id,
                    'menu rows 28px',
                    info.every((menu) => menu.rows.every((height) => height === 28)),
                    JSON.stringify(info.map((menu) => menu.rows)),
                )
                record(
                    id,
                    'menus inside viewport (8px margin)',
                    info.every((menu) => menu.left >= 7.5 && menu.right <= menu.vw - 7.5 && menu.bottom <= menu.vh),
                    JSON.stringify(info.map(({ left, right, top, bottom }) => ({ left, right, top, bottom }))),
                )
                await shot(page, `menu-${width}-${theme}`)
                const target = page.locator('[role=menu]').nth(1).getByRole('menuitem').first()
                const folderName = await target.textContent()
                await target.click()
                await page.waitForTimeout(800)
                const writes = (await mockRequestsFor(context.qa.scope)).filter((request) => request.method !== 'GET')
                record(
                    id,
                    `move to "${folderName}" sends request`,
                    writes.some((request) => /move|messages/.test(request.path)),
                    writes.map((request) => `${request.method} ${request.path} ${JSON.stringify(request.body).slice(0, 80)}`).join(' | '),
                )
            })
        }
    },

    thread: async () => {
        for (const width of widthsFor(WIDTHS))
            for (const theme of themesFor()) {
                const id = `thread-${width}-${theme}`
                await runContext({ id, screen: 'thread', width, theme }, async ({ page }) => {
                    await page.waitForTimeout(700)
                    const read = () =>
                        page.evaluate((detail) => {
                            const section = document.querySelector(detail)
                            const items = [...section.querySelectorAll('[data-thread-item]')]
                            const collapsed = items.map((item) => item.querySelector(':scope > div > button[aria-expanded=false]')).filter(Boolean)
                            const last = items[items.length - 1]
                            const replyBar = [...section.children].find((child) => child.classList.contains('border-t'))
                            const scroller = section.querySelector('.overflow-y-auto')
                            return {
                                count: items.length,
                                collapsedHeights: collapsed.map((button) => button.getBoundingClientRect().height),
                                expanded: items.length - collapsed.length,
                                lastBorderBottom: last
                                    ? [...last.querySelectorAll('*')]
                                          .filter(
                                              (el) =>
                                                  el.getBoundingClientRect().width > 0 &&
                                                  getComputedStyle(el).borderBottomWidth !== '0px' &&
                                                  el.parentElement?.parentElement === last,
                                          )
                                          .map((el) => getComputedStyle(el).borderBottomWidth)
                                    : [],
                                replyBarBorderTop: replyBar ? getComputedStyle(replyBar).borderTopWidth : null,
                                scrollerBottom: scroller?.getBoundingClientRect().bottom,
                                replyTop: replyBar?.getBoundingClientRect().top,
                                toggleLabel: section.querySelector('.h-sub-bar button:last-child')?.textContent?.trim(),
                                countLabel: section.querySelector('.h-sub-bar span')?.textContent?.trim(),
                            }
                        }, DETAIL)
                    const first = await read()
                    record(
                        id,
                        'thread items, collapsed rows 44px',
                        first.count === 5 && first.collapsedHeights.every((height) => height === 44),
                        JSON.stringify(first),
                    )
                    record(
                        id,
                        'last item has no bottom border; reply bar owns the line',
                        first.lastBorderBottom.length === 0 && first.replyBarBorderTop === '1px',
                        `${first.lastBorderBottom} / ${first.replyBarBorderTop}`,
                    )
                    const bar = await subBarCells(page)
                    record(
                        id,
                        'thread sub bar one row 40px',
                        bar.barHeight === 40 &&
                            bar.cells.every((cell) => cell.height === bar.barHeight - 1 && cell.right <= bar.viewport + 0.5) &&
                            bar.barScroll <= 0,
                        bar.cells.map((cell) => `${cell.label}:${cell.width.toFixed(0)}`).join(' '),
                    )
                    const senders = await senderClipping(page)
                    record(
                        id,
                        'expanded sender names not truncated',
                        senders.every((sender) => !sender.nameClipped),
                        senders
                            .map(
                                (sender) =>
                                    `${sender.name}${sender.nameClipped ? '(clipped)' : ''} | ${sender.email}${sender.emailClipped ? '(clipped)' : ''}`,
                            )
                            .join('; '),
                    )
                    if ([380, 1280].includes(width)) await shot(page, `thread-${width}-${theme}`, DETAIL)
                    await page.locator(`${DETAIL_BAR} button`, { hasText: '모두 펼치기' }).click()
                    await page.waitForTimeout(1200)
                    const all = await read()
                    record(
                        id,
                        'expand all opens every item',
                        all.expanded === 5 && all.toggleLabel === '모두 접기',
                        JSON.stringify({ expanded: all.expanded, label: all.toggleLabel }),
                    )
                    const allSenders = await senderClipping(page)
                    record(
                        id,
                        'all expanded sender names not truncated',
                        allSenders.every((sender) => !sender.nameClipped),
                        allSenders.map((sender) => `${sender.name}${sender.nameClipped ? '(clipped)' : ''}`).join('; '),
                    )
                    if (width === 1280) {
                        await page.evaluate((detail) => {
                            const scroller = document.querySelector(`${detail} .overflow-y-auto`)
                            scroller.scrollTop = scroller.scrollHeight
                        }, DETAIL)
                        await page.waitForTimeout(300)
                        await shot(page, `thread-expanded-bottom-${width}-${theme}`, DETAIL)
                    }
                    await page.locator(`${DETAIL_BAR} button`, { hasText: '모두 접기' }).click()
                    await page.waitForTimeout(800)
                    const collapsedAgain = await read()
                    record(
                        id,
                        'collapse all keeps only the last',
                        collapsedAgain.expanded === 1,
                        JSON.stringify({ expanded: collapsedAgain.expanded }),
                    )
                })
            }
    },

    threadCollapseAnimation: async () => {
        for (const theme of themesFor()) {
            const id = `thread-collapse-anim-1280-${theme}`
            await runContext({ id, screen: 'thread', width: 1280, theme }, async ({ page }) => {
                await page.waitForTimeout(700)
                await page.locator(`${DETAIL_BAR} button`, { hasText: '모두 펼치기' }).click()
                await page.waitForTimeout(1200)
                const item = page.locator(`${DETAIL} [data-thread-item]`).nth(1)
                const head = item.locator('button[aria-expanded=true]').first()
                await item.scrollIntoViewIfNeeded()
                const itemId = await item.getAttribute('data-thread-item')
                const cdp = await page.context().newCDPSession(page)
                await cdp.send('Animation.enable')
                await cdp.send('Animation.setPlaybackRate', { playbackRate: 0.1 })
                await head.click()
                await page.waitForTimeout(500)
                await shot(page, `thread-collapse-slow-${theme}`, DETAIL)
                const skeleton = await page.evaluate(
                    (selector) => !!document.querySelector(`${selector} [role=status]`),
                    `${DETAIL} [data-thread-item="${itemId}"]`,
                )
                record(id, 'collapsing content keeps the message (no skeleton flash)', !skeleton)
                const frames = []
                for (let step = 0; step < 6; step += 1) {
                    const sample = await page.evaluate((selector) => {
                        const node = document.querySelector(selector)
                        const lines = [...node.querySelectorAll('*')]
                            .filter(
                                (el) =>
                                    el.getBoundingClientRect().height > 0 &&
                                    getComputedStyle(el).borderBottomWidth === '1px' &&
                                    el.parentElement?.parentElement === node,
                            )
                            .map((el) => `${el.tagName.toLowerCase()}@${el.getBoundingClientRect().bottom.toFixed(1)}`)
                        return { t: performance.now(), lines }
                    }, `${DETAIL} [data-thread-item="${itemId}"]`)
                    frames.push(sample)
                    await page.waitForTimeout(150)
                }
                const maxLines = Math.max(...frames.map((frame) => frame.lines.length))
                record(id, 'collapse: at most one bottom line at any frame', maxLines <= 1, frames.map((frame) => frame.lines.join(',')).join(' | '))
            })
        }
    },

    mobileBack: async () => {
        for (const width of widthsFor([380, 768]))
            for (const theme of themesFor()) {
                const id = `mobile-back-${width}-${theme}`
                await runContext({ id, screen: 'mail-selected', width, theme }, async ({ page }) => {
                    const listHiddenBefore = await page.evaluate(
                        () =>
                            !document.querySelector('main [data-index="0"]') ||
                            document.querySelector('main [data-index="0"]').getBoundingClientRect().width === 0,
                    )
                    record(id, 'single pane shows detail only', listHiddenBefore)
                    await page.locator(`${DETAIL_BAR} button[aria-label="뒤로가기"]`).click()
                    await page.waitForTimeout(800)
                    const after = await page.evaluate(() => ({
                        url: location.search,
                        hasRow: !!document.querySelector('main [data-index="0"]'),
                        hasDetail: !!document.querySelector('section[aria-label="메일 상세"]'),
                    }))
                    record(id, 'back removes messageId and shows list', !after.url.includes('messageId') && after.hasRow, JSON.stringify(after))
                })
            }
    },

    reply: async () => {
        for (const width of widthsFor(WIDTHS))
            for (const theme of themesFor()) {
                const id = `reply-${width}-${theme}`
                await runContext({ id, screen: 'reply', width, theme }, async ({ page }) => {
                    const info = await page.evaluate((detail) => {
                        const form = document.querySelector(`${detail} form`)
                        const rows = [...form.querySelectorAll(':scope > div > .grid')].map((row) => ({
                            label: row.querySelector('label')?.textContent,
                            height: row.getBoundingClientRect().height,
                        }))
                        const toolbar = form.querySelector('[role=toolbar]')
                        const cells = [...toolbar.children].filter((child) => child.getBoundingClientRect().width > 0)
                        const bar = form.querySelector(':scope > .h-sub-bar')
                        const formRect = form.getBoundingClientRect()
                        const toolbarRect = (toolbar.closest('.h-9') ?? toolbar).getBoundingClientRect()
                        const indicator = toolbar.parentElement?.querySelector('[data-slot=toolbar-scroll-button], [data-toolbar-scroll]')
                        return {
                            rows,
                            toolbarHeight: toolbarRect.height,
                            toolbarOverflow: toolbar.scrollWidth - toolbar.clientWidth,
                            toolbarWidth: toolbarRect.width,
                            cellSizes: [
                                ...new Set(cells.map((cell) => `${cell.getBoundingClientRect().width}x${cell.getBoundingClientRect().height}`)),
                            ],
                            barHeight: bar?.getBoundingClientRect().height,
                            barButtons: [...(bar?.querySelectorAll('button') ?? [])].map(
                                (button) =>
                                    `${button.getAttribute('aria-label') ?? button.textContent.trim()}:${button.getBoundingClientRect().height}`,
                            ),
                            formHeight: formRect.height,
                            detailWidth: document.querySelector(detail).getBoundingClientRect().width,
                            indicator: indicator
                                ? { visible: indicator.getBoundingClientRect().width > 0, label: indicator.getAttribute('aria-label') }
                                : null,
                        }
                    }, DETAIL)
                    record(
                        id,
                        'reply rows equal height',
                        info.rows.length >= 2 && new Set(info.rows.map((row) => row.height)).size === 1,
                        JSON.stringify(info.rows),
                    )
                    record(
                        id,
                        'toolbar bar 36px, cells 36 wide fill it',
                        info.toolbarHeight === 36 && info.cellSizes.every((size) => size === '36x35'),
                        `${info.toolbarHeight} ${info.cellSizes}`,
                    )
                    record(
                        id,
                        'action bar cells 40px',
                        info.barButtons.length >= 2 && info.barButtons.every((button) => button.endsWith(':40')),
                        `${info.barButtons.join(' ')} bar=${info.barHeight}`,
                    )
                    const overflowing = info.toolbarOverflow > 0
                    record(
                        id,
                        'toolbar overflow has a visible affordance',
                        !overflowing || info.indicator?.visible === true,
                        `overflow=${info.toolbarOverflow} detailW=${info.detailWidth} indicator=${JSON.stringify(info.indicator)}`,
                    )
                    if ([380, 1024, 1280].includes(width)) await shot(page, `reply-${width}-${theme}`, `${DETAIL} form`)
                })
            }
    },

    replyNarrowToolbar: async () => {
        for (const theme of themesFor()) {
            for (const [width, withAi] of [
                [1280, true],
                [1024, false],
            ].filter(([width]) => widthsFor([width]).length)) {
                const id = `reply-narrow-${width}${withAi ? '-ai' : ''}-${theme}`
                await runContext({ id, screen: 'reply', width, theme }, async ({ page }) => {
                    if (withAi) {
                        await page.getByRole('button', { name: 'AI 어시스턴트' }).first().click()
                        await page.waitForTimeout(1200)
                    }
                    const readToolbar = () =>
                        page.evaluate((detail) => {
                            const toolbar = document.querySelector(`${detail} form [role=toolbar]`)
                            const rect = toolbar.getBoundingClientRect()
                            const cells = [...toolbar.children]
                            const clippedCells = cells
                                .filter((cell) => cell.getBoundingClientRect().right > rect.right + 0.5)
                                .map((cell) => cell.getAttribute('aria-label'))
                            const indicator = toolbar.parentElement?.querySelector('[data-toolbar-scroll]')
                            return {
                                detailWidth: document.querySelector(detail).getBoundingClientRect().width,
                                toolbarWidth: rect.width,
                                overflow: toolbar.scrollWidth - toolbar.clientWidth,
                                scrollLeft: toolbar.scrollLeft,
                                clippedCells,
                                scrollbarHidden: getComputedStyle(toolbar).scrollbarWidth,
                                indicator: indicator
                                    ? {
                                          label: indicator.getAttribute('aria-label'),
                                          width: indicator.getBoundingClientRect().width,
                                          height: indicator.getBoundingClientRect().height,
                                          borderStart: getComputedStyle(indicator).borderInlineStartWidth,
                                      }
                                    : null,
                                lastCellBorderEnd: getComputedStyle(cells[cells.length - 1]).borderInlineEndWidth,
                            }
                        }, DETAIL)
                    const before = await readToolbar()
                    record(id, 'narrow detail pane makes toolbar overflow', before.overflow > 0, JSON.stringify(before))
                    record(
                        id,
                        'clipped cells are signalled (arrow cell)',
                        before.overflow <= 0 || before.indicator?.width > 0,
                        JSON.stringify(before.indicator),
                    )
                    await shot(page, `reply-narrow-${width}${withAi ? '-ai' : ''}-${theme}-start`, `${DETAIL} form`)
                    const toolbar = page.locator(`${DETAIL} form [role=toolbar]`)
                    const box = await toolbar.boundingBox()
                    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
                    await page.mouse.wheel(300, 0)
                    await page.waitForTimeout(300)
                    const wheeled = await readToolbar()
                    record(id, 'horizontal wheel scrolls toolbar', wheeled.scrollLeft > 0, `scrollLeft=${wheeled.scrollLeft}`)
                    await page.evaluate((detail) => {
                        document.querySelector(`${detail} form [role=toolbar]`).scrollLeft = 0
                    }, DETAIL)
                    await page.waitForTimeout(200)
                    if (before.indicator) {
                        await page.locator(`${DETAIL} form [data-toolbar-scroll]`).click()
                        await page.waitForTimeout(500)
                        const clicked = await readToolbar()
                        record(
                            id,
                            'arrow cell scrolls to the end',
                            clicked.scrollLeft >= clicked.overflow - 1 && clicked.clippedCells.length === 0,
                            JSON.stringify({
                                scrollLeft: clicked.scrollLeft,
                                overflow: clicked.overflow,
                                label: clicked.indicator?.label,
                                clipped: clicked.clippedCells,
                            }),
                        )
                        await shot(page, `reply-narrow-${width}${withAi ? '-ai' : ''}-${theme}-end`, `${DETAIL} form`)
                        await page.locator(`${DETAIL} form [data-toolbar-scroll]`).click()
                        await page.waitForTimeout(500)
                        const back = await readToolbar()
                        record(
                            id,
                            'arrow cell at end returns to start',
                            back.scrollLeft <= 1,
                            JSON.stringify({ scrollLeft: back.scrollLeft, label: back.indicator?.label }),
                        )
                    }
                    await page.locator(`${DETAIL} form [role=toolbar] button`).last().focus()
                    await page.waitForTimeout(200)
                    const focused = await readToolbar()
                    record(id, 'focusing the last cell scrolls it into view', focused.scrollLeft > 0, `scrollLeft=${focused.scrollLeft}`)
                })
            }
        }
    },

    hostileBody: async () => {
        const rightToLeftOverride = String.fromCodePoint(0x202e)
        const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="20"><rect width="40" height="20" fill="red"/></svg>'
        const bodyHtml = [
            '<p>x</p><style>a:link { color: rgb(232, 89, 12) } .bg { background: url(' + `${MOCK}/api/mail/messages/1006) }</style>`,
            '<p><a id="absolute" href="https://shop.example/">absolute</a> <a id="relative" href="/order/1">relative</a></p>',
            `<p><a id="disguised" href="https://${rightToLeftOverride}x@evil.example/moc.knab">disguised</a></p>`,
            `<img src="${MOCK}/api/mail/messages/1002"><div class="bg">.</div><img id="svg" src="cid:logo@hostile">`,
        ].join('')
        const attachments = [
            {
                id: 7001,
                filename: `invoice${rightToLeftOverride}fdp.svg`,
                mimeType: 'image/svg+xml',
                sizeBytes: 100,
                isInline: true,
                contentId: 'logo@hostile',
            },
        ]
        const id = 'hostile-body-1280-light'
        await runContext({ id, path: '/ko/mail?accountId=11', width: 1280, theme: 'light' }, async ({ page, context }) => {
            await page.route(/\/api\/mail\/messages\/1005(\?|$)/, async (route) => {
                const response = await route.fetch()
                const json = await response.json()
                return route.fulfill({ response, json: { ...json, data: { ...json.data, bodyHtml, bodyText: null, attachments } } })
            })
            await page.route(/\/attachments\/7001$/, (route) =>
                route.fulfill({
                    contentType: 'image/svg+xml',
                    headers: { 'Access-Control-Allow-Origin': BASE, 'Access-Control-Allow-Credentials': 'true' },
                    body: svg,
                }),
            )
            await page.goto(`${BASE}/ko/mail?accountId=11&messageId=1005`, { waitUntil: 'domcontentloaded' })
            const frame = page.frameLocator(`${DETAIL} iframe`)
            await frame.locator('#absolute').waitFor()
            await page.waitForTimeout(1200)

            const requests = (await mockRequestsFor(context.qa.scope)).filter(
                (request) => /\/messages\/(1002|1006)$/.test(request.path) && !/markRead=false/.test(request.search ?? ''),
            )
            record(id, 'mail body does not call the API', requests.length === 0, requests.map((request) => request.path).join(','))
            const colors = await Promise.all(
                ['#absolute', '#relative'].map((selector) => frame.locator(selector).evaluate((link) => getComputedStyle(link).color)),
            )
            record(id, 'relative link keeps its look', colors[0] === colors[1] && colors[0] === 'rgb(232, 89, 12)', colors.join(' | '))
            await frame.locator('#relative').click()
            await frame.locator('#relative').click({ button: 'middle' })
            await page.waitForTimeout(400)
            record(
                id,
                'relative link does nothing',
                (await page.locator('[role=alertdialog]').count()) === 0 && context.pages().length === 1,
                page.url(),
            )
            const svgUrl = await frame.locator('#svg').getAttribute('src')
            record(id, 'svg image is not a blob of the app', svgUrl?.startsWith('data:image/svg+xml') ?? false, svgUrl?.slice(0, 40))
            await frame.locator('#disguised').click()
            const shownUrl = await page.locator('[role=alertdialog] [data-slot=alert-dialog-description]').textContent()
            record(id, 'dialog shows the address the browser opens', shownUrl === 'https://%E2%80%AEx@evil.example/moc.knab', shownUrl)
        })
    },
    replyFlow: async () => {
        for (const theme of themesFor(['dark'])) {
            const id = `reply-flow-1280-${theme}`
            await runContext({ id, screen: 'reply', width: 1280, theme }, async ({ page, context }) => {
                const toChips = await page.evaluate(
                    (detail) => [...document.querySelectorAll(`${detail} form .grid`)][0].querySelectorAll('span.inline-flex').length,
                    DETAIL,
                )
                record(id, 'reply prefilled recipient chip', toChips === 1, String(toChips))
                await page.locator(`${DETAIL} form button`, { hasText: '숨은참조' }).click()
                await page.waitForTimeout(300)
                const rows = await page.evaluate(
                    (detail) =>
                        [...document.querySelectorAll(`${detail} form .grid`)].map(
                            (row) => `${row.querySelector('label').textContent}:${row.getBoundingClientRect().height}`,
                        ),
                    DETAIL,
                )
                record(
                    id,
                    'bcc row appears, rows equal height',
                    rows.length === 3 && new Set(rows.map((row) => row.split(':')[1])).size === 1,
                    rows.join(' '),
                )
                await page.locator(`${DETAIL} form .tiptap`).click()
                await page.keyboard.type('확인했습니다. 감사합니다.')
                await shot(page, `reply-flow-filled-${theme}`, `${DETAIL} form`)
                await page.locator(`${DETAIL} form button[type=submit]`).click()
                await page.waitForTimeout(1200)
                const sends = (await mockRequestsFor(context.qa.scope)).filter((request) => request.method === 'POST' && /reply/.test(request.path))
                record(
                    id,
                    'submit posts reply',
                    sends.length === 1,
                    sends.map((request) => `${request.path} ${JSON.stringify(request.body).slice(0, 120)}`).join(' | '),
                )
                const quotedHtml = sends[0]?.body?.bodyHtml ?? ''
                const quotedStyle = /<style[^>]*>[\s\S]*?<\/style>/.exec(quotedHtml)?.[0] ?? ''
                record(
                    id,
                    'quote keeps head style without comment marks',
                    quotedStyle.includes('.rich-table { border-collapse: collapse }') && !quotedStyle.includes('<!--'),
                    quotedStyle,
                )
                record(
                    id,
                    'quote drops script and noscript',
                    quotedHtml.length > 0 && !/HIDDEN-(SCRIPT|NOSCRIPT)/.test(quotedHtml),
                    `length=${quotedHtml.length}`,
                )
                const formGone = (await page.locator(`${DETAIL} form`).count()) === 0
                record(id, 'form closes after send', formGone)
            })
        }
    },

    compose: async () => {
        for (const width of widthsFor(WIDTHS))
            for (const theme of themesFor()) {
                const id = `compose-${width}-${theme}`
                await runContext({ id, screen: 'compose', width, theme }, async ({ page }) => {
                    await page.waitForTimeout(400)
                    const info = await page.evaluate((dialog) => {
                        const el = document.querySelector(dialog)
                        const rect = el.getBoundingClientRect()
                        const style = getComputedStyle(el)
                        const head = el.querySelector('[data-slot=dialog-header]')
                        const close = head?.querySelector('button')
                        const rows = [...el.querySelectorAll('form > .grid')].map(
                            (row) => `${row.querySelector('label')?.textContent}:${row.getBoundingClientRect().height}`,
                        )
                        const toolbar = el.querySelector('[role=toolbar]')
                        const toolbarBar = toolbar.closest('.h-9') ?? toolbar
                        const cells = [...toolbar.children]
                        const bar = el.querySelector('form > .h-sub-bar')
                        return {
                            rect: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height },
                            viewport: { w: document.documentElement.clientWidth, h: innerHeight },
                            transform: style.transform,
                            translate: style.translate,
                            radius: style.borderTopLeftRadius,
                            borderWidth: style.borderTopWidth,
                            headHeight: head?.getBoundingClientRect().height,
                            closeSize: close ? `${close.getBoundingClientRect().width}x${close.getBoundingClientRect().height}` : null,
                            closeLabel: close?.getAttribute('aria-label'),
                            rows,
                            toolbarHeight: toolbarBar.getBoundingClientRect().height,
                            barCells: [...(bar?.querySelectorAll('button') ?? [])].map((button) => button.getBoundingClientRect().height),
                            toolbarIndicator: !!toolbarBar.querySelector('[data-toolbar-scroll]'),
                            toolbarOverflow: toolbar.scrollWidth - toolbar.clientWidth,
                            cellSizes: [
                                ...new Set(cells.map((cell) => `${cell.getBoundingClientRect().width}x${cell.getBoundingClientRect().height}`)),
                            ],
                            barHeight: bar?.getBoundingClientRect().height,
                            overflowingDescendants: [...el.querySelectorAll('*')]
                                .filter(
                                    (node) =>
                                        !node.classList.contains('sr-only') &&
                                        getComputedStyle(node).overflowX === 'hidden' &&
                                        getComputedStyle(node).textOverflow !== 'ellipsis' &&
                                        node.scrollWidth - node.clientWidth > 1,
                                )
                                .map((node) => node.className.toString().slice(0, 40))
                                .slice(0, 5),
                        }
                    }, DIALOG)
                    if (isDesktop(width)) {
                        const leftGap = info.rect.left
                        const rightGap = info.viewport.w - info.rect.right
                        const topGap = info.rect.top
                        const bottomGap = info.viewport.h - info.rect.bottom
                        record(
                            id,
                            'desktop dialog <= 1024px wide, centered, no transform',
                            info.rect.width <= 1024.5 &&
                                Math.abs(leftGap - rightGap) <= 1 &&
                                Math.abs(topGap - bottomGap) <= 1 &&
                                info.transform === 'none' &&
                                (info.translate === 'none' || info.translate === '0px'),
                            JSON.stringify({
                                ...info.rect,
                                leftGap,
                                rightGap,
                                topGap,
                                bottomGap,
                                transform: info.transform,
                                translate: info.translate,
                            }),
                        )
                    } else {
                        record(
                            id,
                            'mobile dialog full screen',
                            Math.abs(info.rect.width - info.viewport.w) <= 0.5 &&
                                Math.abs(info.rect.height - info.viewport.h) <= 0.5 &&
                                info.rect.left === 0 &&
                                info.rect.top === 0 &&
                                info.borderWidth === '0px',
                            JSON.stringify({ ...info.rect, viewport: info.viewport, border: info.borderWidth }),
                        )
                    }
                    record(id, 'dialog radius 0', info.radius === '0px', info.radius)
                    record(
                        id,
                        'head 40px, close cell 40 wide fills it, named',
                        info.headHeight === 40 && info.closeSize === '40x39' && info.closeLabel === '닫기',
                        `${info.headHeight} ${info.closeSize} ${info.closeLabel}`,
                    )
                    record(
                        id,
                        'field rows equal height',
                        info.rows.length === 4 && new Set(info.rows.map((row) => row.split(':')[1])).size === 1,
                        info.rows.join(' '),
                    )
                    record(
                        id,
                        'toolbar bar 36px, cells 36 wide fill it',
                        info.toolbarHeight === 36 && info.cellSizes.every((size) => size === '36x35'),
                        `${info.toolbarHeight} ${info.cellSizes} overflow=${info.toolbarOverflow}`,
                    )
                    record(
                        id,
                        'toolbar overflow has a visible affordance',
                        info.toolbarOverflow <= 0 || info.toolbarIndicator,
                        `overflow=${info.toolbarOverflow} indicator=${info.toolbarIndicator}`,
                    )
                    record(
                        id,
                        'action bar cells 40px',
                        info.barCells.length >= 2 && info.barCells.every((height) => height === 40),
                        `${info.barCells} bar=${info.barHeight}`,
                    )
                    record(id, 'no clipped descendants', info.overflowingDescendants.length === 0, info.overflowingDescendants.join(' | '))
                    if ([380, 1280, 1920].includes(width)) await shot(page, `compose-${width}-${theme}`)
                })
            }
    },

    composeInteract: async () => {
        for (const [width, theme] of [
            [1280, 'dark'],
            [380, 'light'],
        ].filter(([width, theme]) => widthsFor([width]).length && themesFor([theme]).length)) {
            const id = `compose-interact-${width}-${theme}`
            await runContext({ id, screen: 'compose', width, theme }, async ({ page, context }) => {
                const toInput = page.locator(`${DIALOG} input#to`)
                await toInput.click()
                await toInput.pressSequentially('min', { delay: 30 })
                await page.waitForSelector('[role=listbox][aria-label]', { timeout: 5000 })
                await page.waitForTimeout(300)
                const pop = await page.evaluate(() => {
                    const list = document.querySelector('[role=listbox][aria-label]')
                    const surface = list.closest('[data-slot=popover-content]')
                    const rect = surface.getBoundingClientRect()
                    return {
                        options: [...list.querySelectorAll('[role=option]')].map((option) => option.getBoundingClientRect().height),
                        left: rect.left,
                        right: rect.right,
                        vw: innerWidth,
                        shadow: getComputedStyle(surface).boxShadow !== 'none',
                        radius: getComputedStyle(surface).borderTopLeftRadius,
                    }
                })
                record(
                    id,
                    'suggestion popover: rows 28px, inside viewport, radius 0',
                    pop.options.length >= 1 &&
                        pop.options.every((height) => height === 28) &&
                        pop.left >= 0 &&
                        pop.right <= pop.vw &&
                        pop.radius === '0px',
                    JSON.stringify(pop),
                )
                await shot(page, `compose-suggest-${width}-${theme}`)
                await toInput.press('ArrowDown')
                await toInput.press('Enter')
                await page.waitForTimeout(300)
                const chips = await page.evaluate(
                    (dialog) => [...document.querySelectorAll(`${dialog} form > .grid`)][1].querySelectorAll('span.inline-flex').length,
                    DIALOG,
                )
                const chipHeight = await page.evaluate(
                    (dialog) =>
                        [...document.querySelectorAll(`${dialog} form > .grid`)][1].querySelector('span.inline-flex')?.getBoundingClientRect().height,
                    DIALOG,
                )
                record(id, 'ArrowDown + Enter adds a 24px chip', chips === 1 && chipHeight === 24, `chips=${chips} h=${chipHeight}`)
                await toInput.press('Escape')
                await page.waitForTimeout(200)
                record(id, 'Escape closes suggestions', (await page.locator('[role=listbox][aria-label]').count()) === 0)
                await page.locator(`${DIALOG} input#subject`).click()
                await page.locator(`${DIALOG} input#subject`).fill('QA 제목')
                const statusSeen = await page
                    .waitForFunction(
                        (dialog) => document.querySelector(`${dialog} form > .h-sub-bar [aria-live]`)?.textContent?.includes('저장됨'),
                        DIALOG,
                        { timeout: 8000 },
                    )
                    .then(() => true)
                    .catch(() => false)
                const drafts = (await mockRequestsFor(context.qa.scope, '/api/mail/drafts')).filter((request) => request.method !== 'GET')
                record(
                    id,
                    'autosave shows 저장됨 and posts draft',
                    statusSeen && drafts.length >= 1,
                    drafts.map((request) => `${request.method} ${request.path}`).join(' | '),
                )
                await shot(page, `compose-saved-${width}-${theme}`, `${DIALOG} form > .h-sub-bar`)
                await page.locator(`${DIALOG} button[aria-label="텍스트 색상"]`).click()
                await page.waitForSelector('[data-slot=popover-content] button[aria-label]', { timeout: 5000 })
                await page.waitForTimeout(250)
                const colorPop = await page.evaluate(() => {
                    const surface = [...document.querySelectorAll('[data-slot=popover-content]')].pop()
                    const rect = surface.getBoundingClientRect()
                    const swatches = [...surface.querySelectorAll('.grid button')]
                    return {
                        count: swatches.length,
                        labels: swatches.slice(0, 3).map((swatch) => swatch.getAttribute('aria-label')),
                        left: rect.left,
                        right: rect.right,
                        vw: innerWidth,
                    }
                })
                record(
                    id,
                    'color popover 15 swatches inside viewport',
                    colorPop.count === 15 && colorPop.left >= 0 && colorPop.right <= colorPop.vw,
                    JSON.stringify(colorPop),
                )
                record(
                    id,
                    'swatch names are words, not hex',
                    colorPop.labels.every((label) => !label.startsWith('#')),
                    colorPop.labels.join(','),
                )
                await shot(page, `compose-color-${width}-${theme}`)
                const reset = page.locator('[data-slot=popover-content] button', { hasText: '색상 초기화' })
                await page.keyboard.press('Tab')
                await reset.focus()
                await page.waitForTimeout(250)
                const resetFocus = await reset.evaluate((node) => {
                    const style = getComputedStyle(node)
                    const surface = node.closest('[data-slot=popover-content]').getBoundingClientRect()
                    const rect = node.getBoundingClientRect()
                    return {
                        borderWidths: [style.borderTopWidth, style.borderRightWidth, style.borderBottomWidth, style.borderLeftWidth].join(' '),
                        borderColor: style.borderTopColor,
                        boxShadow: style.boxShadow.slice(0, 80),
                        outline: style.outlineStyle,
                        touchesSurfaceEdges: Math.abs(rect.bottom - (surface.bottom - 1)) <= 0.5 && Math.abs(rect.left - (surface.left + 1)) <= 0.5,
                        visible: node.matches(':focus-visible'),
                    }
                })
                const borderFocus = resetFocus.borderWidths !== '0px 0px 0px 0px' && resetFocus.touchesSurfaceEdges
                record(
                    id,
                    'reset cell focus is one inset line (no border next to surface border)',
                    resetFocus.visible && !borderFocus,
                    JSON.stringify(resetFocus),
                )
                await shot(page, `compose-color-reset-focus-${width}-${theme}`, '[data-slot=popover-content]')
                await page.keyboard.press('Escape')
                await page.waitForTimeout(250)
                await page.locator(`${DIALOG} .tiptap`).click()
                await page.keyboard.type('링크 텍스트')
                await page.keyboard.down('Shift')
                for (let i = 0; i < 3; i += 1) await page.keyboard.press('ArrowLeft')
                await page.keyboard.up('Shift')
                await page.locator(`${DIALOG} button[aria-label="링크"]`).click()
                await page.waitForSelector('[data-slot=popover-content] input', { timeout: 5000 })
                await page.locator('[data-slot=popover-content] input').fill('https://example.com')
                await shot(page, `compose-link-${width}-${theme}`)
                await page.locator('[data-slot=popover-content] button[type=submit]').click()
                await page.waitForTimeout(300)
                const linkHtml = await page.locator(`${DIALOG} .tiptap a`).count()
                record(id, 'link popover inserts link', linkHtml === 1, String(linkHtml))
                const boldPressed = async () => page.locator(`${DIALOG} button[aria-label="굵게"]`).getAttribute('aria-pressed')
                await page.locator(`${DIALOG} button[aria-label="굵게"]`).click()
                await page.waitForTimeout(200)
                const pressed = await boldPressed()
                const pressedStyle = await page
                    .locator(`${DIALOG} button[aria-label="굵게"]`)
                    .evaluate((node) => getComputedStyle(node).backgroundColor)
                record(id, 'bold toggle shows pressed state', pressed === 'true', `${pressed} bg=${pressedStyle}`)
                const beforeClose = (await mockRequestsFor(context.qa.scope, '/api/mail/drafts')).filter((request) => request.method !== 'GET').length
                await page.locator(`${DIALOG} [data-slot=dialog-header] button[aria-label="닫기"]`).click()
                await page.waitForTimeout(1200)
                const afterClose = (await mockRequestsFor(context.qa.scope, '/api/mail/drafts')).filter((request) => request.method !== 'GET').length
                record(
                    id,
                    'close cell closes dialog and flushes draft',
                    (await page.locator(DIALOG).count()) === 0 && afterClose > beforeClose,
                    `${beforeClose} -> ${afterClose}`,
                )
            })
        }
    },

    toolbarActiveState: async () => {
        for (const theme of themesFor(['dark'])) {
            const id = `toolbar-active-1280-${theme}`
            await runContext({ id, screen: 'compose', width: 1280, theme }, async ({ page }) => {
                const bold = page.locator(`${DIALOG} button[aria-label="굵게"]`)
                await page.locator(`${DIALOG} .tiptap`).click()
                await page.keyboard.press('ControlOrMeta+Home')
                await page.keyboard.type('plain ')
                await page.keyboard.press('ControlOrMeta+B')
                await page.keyboard.type('bold')
                await page.waitForTimeout(150)
                const inBold = await bold.getAttribute('aria-pressed')
                await page.keyboard.press('Home')
                await page.waitForTimeout(150)
                const atStart = await bold.getAttribute('aria-pressed')
                await page.keyboard.press('End')
                await page.waitForTimeout(150)
                const atEnd = await bold.getAttribute('aria-pressed')
                record(
                    id,
                    'bold pressed follows the caret (selection-only moves)',
                    inBold === 'true' && atStart === 'false' && atEnd === 'true',
                    `afterTypingBold=${inBold} home=${atStart} end=${atEnd}`,
                )
                await shot(page, `toolbar-active-${theme}`, `${DIALOG} [role=toolbar]`)
            })
        }
    },

    focusWalkForms: async () => {
        const walk = async (page, count, scopeSelector) => {
            const stops = []
            for (let step = 0; step < count; step += 1) {
                await page.keyboard.press('Tab')
                await page.waitForTimeout(160)
                const info = await page.evaluate((scope) => {
                    const element = document.activeElement
                    if (!element || element === document.body) return null
                    const inScope = !!element.closest(scope)
                    const ringProbe = document.createElement('span')
                    ringProbe.style.color = 'var(--sp-ring)'
                    document.body.appendChild(ringProbe)
                    const ring = getComputedStyle(ringProbe).color
                    ringProbe.remove()
                    const linesOf = (node) => {
                        const style = getComputedStyle(node)
                        const outline = style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0
                        const shadow =
                            style.boxShadow !== 'none' &&
                            style.boxShadow
                                .split(/,(?![^(]*\))/)
                                .some(
                                    (part) =>
                                        part.trim() &&
                                        !/^(rgba\(0, 0, 0, 0\)|oklab\([^)]*\/ 0\)|transparent)/.test(part.trim()) &&
                                        !/0px 0px 0px 0px$/.test(part.trim()),
                                )
                        const borderRing =
                            [style.borderTopWidth, style.borderBottomWidth, style.borderLeftWidth, style.borderRightWidth].some(
                                (width) => parseFloat(width) > 0,
                            ) && [style.borderTopColor, style.borderBottomColor].includes(ring)
                        return [outline, shadow, borderRing].filter(Boolean).length
                    }
                    let ancestorLines = 0
                    let parent = element.parentElement
                    for (let depth = 0; parent && depth < 4; depth += 1) {
                        const style = getComputedStyle(parent)
                        if (style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0) ancestorLines += 1
                        parent = parent.parentElement
                    }
                    return {
                        inScope,
                        tag: element.tagName.toLowerCase(),
                        label: (element.getAttribute('aria-label') ?? element.id ?? element.textContent ?? '').trim().slice(0, 24),
                        own: linesOf(element),
                        ancestorLines,
                        visible: element.matches(':focus-visible') || element.isContentEditable,
                    }
                }, scopeSelector)
                if (info) stops.push(info)
            }
            return stops
        }
        for (const [screen, scope, width] of [
            ['compose', DIALOG, 1280],
            ['reply', `${DETAIL} form`, 1280],
        ]) {
            for (const theme of themesFor()) {
                const id = `focus-${screen}-${width}-${theme}`
                await runContext({ id, screen, width, theme }, async ({ page }) => {
                    if (screen === 'reply') await page.locator(`${DETAIL} form input#reply-to`).focus()
                    const stops = (await walk(page, 30, scope)).filter((stop) => stop.inScope)
                    const bad = stops.filter((stop) => stop.tag !== 'div' && stop.own + stop.ancestorLines !== 1)
                    record(
                        id,
                        `focus stops in form show exactly one line (${stops.length} stops)`,
                        stops.length >= 10 && bad.length === 0,
                        bad
                            .map((stop) => `${stop.tag}[${stop.label}] own=${stop.own} anc=${stop.ancestorLines}`)
                            .join(' | ')
                            .slice(0, 400),
                    )
                })
            }
        }
    },

    detailStates: async () => {
        for (const [width, theme] of [
            [1280, 'dark'],
            [380, 'light'],
        ].filter(([width, theme]) => widthsFor([width]).length && themesFor([theme]).length)) {
            const loadingId = `detail-loading-${width}-${theme}`
            await runContext(
                {
                    id: loadingId,
                    path: '/ko/mail?accountId=11&messageId=1003',
                    width,
                    theme,
                    cookies: { mock_delay: '60000', mock_delay_on: 'message' },
                },
                async ({ page }) => {
                    await page.waitForSelector(`${DETAIL} [role=status]`, { timeout: 15000 })
                    const info = await page.evaluate((detail) => {
                        const section = document.querySelector(detail)
                        const bar = section.querySelector(':scope > .h-sub-bar')
                        return {
                            barHeight: bar?.getBoundingClientRect().height,
                            skeletons: section.querySelectorAll('[data-slot=skeleton]').length,
                            radius: [...section.querySelectorAll('[data-slot=skeleton]')]
                                .map((el) => getComputedStyle(el).borderTopLeftRadius)
                                .slice(0, 3),
                        }
                    }, DETAIL)
                    record(loadingId, 'loading: sub bar + detail-shaped skeleton', info.barHeight === 40 && info.skeletons >= 6, JSON.stringify(info))
                    await shot(page, `detail-loading-${width}-${theme}`, DETAIL)
                },
            )
            const errorId = `detail-error-${width}-${theme}`
            await runContext(
                { id: errorId, path: '/ko/mail?accountId=11&messageId=1003', width, theme, cookies: { mock_fail: 'message' }, allowStatus: [500] },
                async ({ page }) => {
                    const alert = await page
                        .waitForSelector(`${DETAIL} [role=alert]`, { timeout: 25000 })
                        .then(() => true)
                        .catch(() => false)
                    const info = await page.evaluate((detail) => {
                        const section = document.querySelector(detail)
                        return {
                            text: section.querySelector('[role=alert]')?.textContent?.slice(0, 60),
                            buttons: [...section.querySelectorAll('[role=alert] button, [role=alert] ~ * button')].map((button) =>
                                button.textContent.trim(),
                            ),
                            barHeight: section.querySelector(':scope > .h-sub-bar')?.getBoundingClientRect().height,
                        }
                    }, DETAIL)
                    record(
                        errorId,
                        'error: alert + retry under the sub bar',
                        alert && info.barHeight === 40 && info.buttons.some((text) => text.includes('다시')),
                        JSON.stringify(info),
                    )
                    await shot(page, `detail-error-${width}-${theme}`, DETAIL)
                },
            )
        }
    },

    attachmentsUpload: async () => {
        for (const [screen, scope, width, theme] of [
            ['compose', DIALOG, 1280, 'dark'],
            ['reply', `${DETAIL} form`, 1024, 'light'],
            ['compose', DIALOG, 380, 'light'],
        ].filter(([, , width, theme]) => widthsFor([width]).length && themesFor([theme]).length)) {
            const id = `upload-${screen}-${width}-${theme}`
            await runContext({ id, screen, width, theme }, async ({ page, context }) => {
                const input = page.locator(`${scope} input[type=file][multiple]`)
                await input.setInputFiles([
                    {
                        name: 'quarterly-report-final-version-with-a-very-long-file-name.pdf',
                        mimeType: 'application/pdf',
                        buffer: Buffer.from('%PDF-1.4 test'),
                    },
                    { name: 'photo.png', mimeType: 'image/png', buffer: Buffer.from('png') },
                ])
                await page.waitForTimeout(1200)
                const info = await page.evaluate((selector) => {
                    const root = document.querySelector(selector)
                    const chips = [...root.querySelectorAll('[data-slot=attachment]')]
                    const holder = chips[0]?.parentElement
                    return {
                        chips: chips.map((chip) => ({
                            h: chip.getBoundingClientRect().height,
                            w: chip.getBoundingClientRect().width,
                            text: chip.textContent.trim().slice(0, 40),
                            radius: getComputedStyle(chip).borderTopLeftRadius,
                            remove: chip.querySelector('button')?.getAttribute('aria-label'),
                        })),
                        holderOverflow: holder ? holder.scrollWidth - holder.clientWidth : null,
                        holderRight: holder?.getBoundingClientRect().right,
                        vw: innerWidth,
                    }
                }, scope)
                const uploads = (await mockRequestsFor(context.qa.scope, '/api/mail/uploads')).filter((request) => request.method === 'POST')
                record(id, 'two uploads posted, two chips shown', uploads.length === 2 && info.chips.length === 2, JSON.stringify(info.chips))
                record(
                    id,
                    'chips fit the form width, radius 2px',
                    info.holderOverflow <= 0 && info.holderRight <= info.vw && info.chips.every((chip) => chip.radius === '2px'),
                    `overflow=${info.holderOverflow} right=${info.holderRight}`,
                )
                await shot(page, `upload-${screen}-${width}-${theme}`, scope)
                await page.locator(`${scope} [data-slot=attachment] button`).first().click()
                await page.waitForTimeout(600)
                const left = await page.locator(`${scope} [data-slot=attachment]`).count()
                const deletes = (await mockRequestsFor(context.qa.scope, '/api/mail/uploads')).filter((request) => request.method === 'DELETE')
                record(id, 'remove button removes chip (and deletes upload)', left === 1, `left=${left} deletes=${deletes.length}`)
            })
        }
    },

    draftResume: async () => {
        for (const [width, theme, cookies, label] of [
            [1280, 'dark', {}, 'ok'],
            [380, 'light', {}, 'ok'],
            [1280, 'light', { mock_fail: 'message' }, 'fail'],
        ].filter(([width, theme]) => widthsFor([width]).length && themesFor([theme]).length)) {
            const id = `draft-${label}-${width}-${theme}`
            await runContext(
                { id, path: '/ko/mail?accountId=11&folderId=1103', width, theme, cookies, allowStatus: label === 'fail' ? [500] : [] },
                async ({ page }) => {
                    await page.waitForSelector('main [data-index="0"]', { timeout: 15000 })
                    await page.locator('main [data-index="0"]').click()
                    await page.waitForSelector(DIALOG, { timeout: 8000 })
                    if (label === 'ok') {
                        await page.waitForSelector(`${DIALOG} input#subject`, { timeout: 8000 })
                        await page.waitForTimeout(500)
                        const info = await page.evaluate(
                            (dialog) => ({
                                title: document.querySelector(`${dialog} [data-slot=dialog-title]`)?.textContent,
                                subject: document.querySelector(`${dialog} input#subject`)?.value,
                                chips: document.querySelectorAll(`${dialog} form > .grid span.inline-flex`).length,
                                body: document.querySelector(`${dialog} .tiptap`)?.textContent?.slice(0, 40),
                            }),
                            DIALOG,
                        )
                        record(
                            id,
                            'draft resume fills title, subject, recipient, body',
                            info.title === '임시보관 편집' && !!info.subject && info.chips >= 1 && !!info.body,
                            JSON.stringify(info),
                        )
                    } else {
                        const alert = await page
                            .waitForSelector(`${DIALOG} [role=alert]`, { timeout: 20000 })
                            .then(() => true)
                            .catch(() => false)
                        const info = await page.evaluate(
                            (dialog) => ({
                                text: document.querySelector(`${dialog} [role=alert]`)?.textContent?.slice(0, 80),
                                retry: [...document.querySelectorAll(`${dialog} button`)].map((button) => button.textContent.trim()).filter(Boolean),
                            }),
                            DIALOG,
                        )
                        record(
                            id,
                            'draft load failure shows alert + retry',
                            alert && info.retry.some((text) => text.includes('다시')),
                            JSON.stringify(info),
                        )
                    }
                    await shot(page, `draft-${label}-${width}-${theme}`)
                },
            )
        }
    },
}

for (const [name, run] of Object.entries(CHECKS)) {
    if (only.length && !only.includes(name)) continue
    await run()
}
await browser.close()
for (const item of results) console.log(`${item.status} ${item.id} ${item.check}${item.detail ? ` :: ${item.detail}` : ''}`)
console.log(`\nshots: ${shots.length}`)
for (const path of shots) console.log(path)
const counts = results.reduce((acc, item) => ({ ...acc, [item.status]: (acc[item.status] ?? 0) + 1 }), {})
console.log(JSON.stringify(counts))
process.exitCode = results.some((item) => item.status === 'FAIL') ? 1 : 0
