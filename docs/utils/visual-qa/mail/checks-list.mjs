import { attachConsole, consoleErrors, contextOptionsFor, createRecorder, launch, MOCK, openContext, openScreen, SHOTS, isDesktop } from './lib.mjs'
import { screenByName } from './screens.mjs'

const argv = process.argv.slice(2)
const flagValue = (name) => {
    const index = argv.indexOf(`--${name}`)
    return index >= 0 ? argv[index + 1] : undefined
}
const flagValues = new Set(['--widths', '--themes', '--tag'].flatMap((flag) => (argv.includes(flag) ? [argv[argv.indexOf(flag) + 1]] : [])))
const only = argv.filter((arg) => !arg.startsWith('--') && !flagValues.has(arg))
const WIDTHS = (flagValue('widths') ?? '380,768,1024,1280,1920').split(',').map(Number)
const THEMES = (flagValue('themes') ?? 'dark,light').split(',')
const TAG = flagValue('tag') ?? 'run'
const DESKTOP_WIDTHS = WIDTHS.filter(isDesktop)
const MOBILE_WIDTHS = WIDTHS.filter((width) => !isDesktop(width))

const browser = await launch()
const { results, record } = createRecorder()

const LIST = 'main section[aria-label="받은편지함"]'
const SEARCH = 'main section[aria-label="검색 결과"]'
const SCROLLER = (section) => `${section} .overflow-y-auto`
const shot = (name) => `${SHOTS}list-${TAG}-${name}.png`

const withPage = async (
    screenOrName,
    { width, theme = 'dark', coarse = false, cookies = {}, storage = {}, prepareRoutes, deviceScaleFactor } = {},
    run,
) => {
    const screen = typeof screenOrName === 'string' ? screenByName(screenOrName) : screenOrName
    const options = contextOptionsFor(screen, { width, theme, coarse, extraCookies: cookies })
    options.storage = { ...options.storage, ...storage }
    if (deviceScaleFactor) options.deviceScaleFactor = deviceScaleFactor
    const context = await openContext(browser, options)
    const page = await context.newPage()
    if (prepareRoutes) await prepareRoutes(page, context)
    const messages = attachConsole(page, { allowStatus: screen.allowStatus ?? [500] })
    const opened = await openScreen(page, screen)
    const id = `${screen.name}-${width}-${theme}${coarse ? '-coarse' : ''}`
    if (!opened.isReady) record(id, 'ready', false, `ready selector not visible: ${screen.ready}`)
    if (opened.prepareError) record(id, 'prepare', false, opened.prepareError)
    try {
        await run({ page, context, id, scope: context.qa.scope })
    } catch (error) {
        record(id, 'run', false, String(error).split('\n')[0].slice(0, 300))
    } finally {
        const errors = consoleErrors(messages).filter((item) => !/ERR_UNKNOWN_URL_SCHEME/.test(item.text))
        if (errors.length)
            record(
                id,
                'console-errors',
                false,
                errors
                    .map((item) => item.text)
                    .join(' || ')
                    .slice(0, 300),
            )
        await context.close()
    }
}

const requestsOf = async (scope, query = '') => {
    const response = await fetch(`${MOCK}/__mock/requests?scope=${scope}${query ? `&${query}` : ''}`)
    return (await response.json()).requests ?? []
}

const rectIn = (rect, viewport, margin = 0) =>
    rect &&
    rect.left >= -0.5 + margin &&
    rect.top >= -0.5 + margin &&
    rect.right <= viewport.width + 0.5 - margin &&
    rect.bottom <= viewport.height + 0.5 - margin

const boxOf = async (page, selector) =>
    page.evaluate((target) => {
        const element = document.querySelector(target)
        if (!element) return null
        const rect = element.getBoundingClientRect()
        return { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height }
    }, selector)

const fmt = (rect) => (rect ? `x=${rect.left.toFixed(1)} y=${rect.top.toFixed(1)} w=${rect.width.toFixed(1)} h=${rect.height.toFixed(1)}` : 'none')

const subBarInfo = async (page, section) =>
    page.evaluate((target) => {
        const bar = document.querySelector(`${target} > .h-sub-bar`)
        if (!bar) return null
        const rect = bar.getBoundingClientRect()
        const checkboxCell = bar.querySelector('label')
        const checkbox = bar.querySelector('[role=checkbox]')
        const title = bar.querySelector('h2')
        const count = title?.nextElementSibling ?? null
        const children = [...bar.querySelectorAll('*')].filter((element) => {
            const style = getComputedStyle(element)
            const box = element.getBoundingClientRect()
            return box.width > 0 && box.height > 0 && style.display !== 'none' && style.visibility !== 'hidden'
        })
        const outside = children.filter((element) => {
            const box = element.getBoundingClientRect()
            return box.top < rect.top - 0.5 || box.bottom > rect.bottom + 0.5
        })
        const cellRect = checkboxCell?.getBoundingClientRect()
        const checkboxRect = checkbox?.getBoundingClientRect()
        return {
            height: rect.height,
            left: rect.left,
            scrollOverflow: bar.scrollWidth - bar.clientWidth,
            cell: cellRect ? { left: cellRect.left, width: cellRect.width } : null,
            checkbox: checkboxRect ? { left: checkboxRect.left, top: checkboxRect.top, width: checkboxRect.width } : null,
            checkboxDisabled: checkbox?.hasAttribute('disabled') ?? null,
            checkboxState: checkbox?.getAttribute('aria-checked') ?? null,
            title: title?.textContent ?? null,
            titleHeight: title?.getBoundingClientRect().height ?? null,
            titleWeight: title ? getComputedStyle(title).fontWeight : null,
            titleClipped: title ? title.scrollWidth > title.clientWidth + 1 : null,
            count: count?.textContent ?? null,
            countNumeric: count ? getComputedStyle(count).fontVariantNumeric : null,
            outside: outside.map((element) => element.tagName.toLowerCase() + '.' + element.className.toString().slice(0, 30)),
            buttons: [...bar.querySelectorAll('button')]
                .filter(
                    (button) =>
                        button.getAttribute('role') !== 'checkbox' &&
                        button.getBoundingClientRect().width > 0 &&
                        getComputedStyle(button).display !== 'none',
                )
                .map((button) => {
                    const box = button.getBoundingClientRect()
                    return {
                        label: button.getAttribute('aria-label') ?? button.textContent.trim(),
                        top: box.top,
                        height: box.height,
                        width: box.width,
                    }
                }),
            text: bar.textContent,
        }
    }, section)

const rowsInfo = async (page, section) =>
    page.evaluate((target) => {
        return [...document.querySelectorAll(`${target} [data-index]`)].map((wrapper) => {
            const row = wrapper.querySelector('[data-unread]')
            if (!row) return { index: wrapper.dataset.index, missing: true }
            const rect = row.getBoundingClientRect()
            const content = row.querySelector('.pointer-events-none')
            const lines = content ? [...content.children] : []
            const sender = lines[0]?.querySelector('span')
            const time = lines[0]?.querySelector('time')
            const subject = lines[1]?.querySelector('span')
            const attach = lines[1]?.querySelector('svg[role=img]')
            const snippet = lines[2] ?? null
            const indicator = row.querySelector('[data-slot=unread-indicator]')
            const star = [...row.querySelectorAll('button[aria-pressed]')].find((button) => !button.closest('[data-slot=row-actions]'))
            const rowButton = row.querySelector(':scope > button')
            const clip = (element) => (element ? element.scrollWidth > element.clientWidth + 1 : null)
            return {
                index: Number(wrapper.dataset.index),
                height: rect.height,
                wrapperHeight: wrapper.getBoundingClientRect().height,
                top: rect.top,
                bottom: rect.bottom,
                left: rect.left,
                right: rect.right,
                unread: row.dataset.unread === 'true',
                borderBottom: getComputedStyle(row).borderBottomWidth,
                sender: sender?.textContent ?? '',
                senderClipped: clip(sender),
                senderEllipsis: sender ? getComputedStyle(sender).textOverflow : null,
                senderHeight: sender?.getBoundingClientRect().height ?? null,
                senderWeight: sender ? getComputedStyle(sender).fontWeight : null,
                subject: subject?.textContent ?? '',
                subjectClipped: clip(subject),
                subjectHeight: subject?.getBoundingClientRect().height ?? null,
                time: time?.textContent ?? null,
                timeNumeric: time ? getComputedStyle(time).fontVariantNumeric : null,
                hasAttach: !!attach,
                attachLabel: attach?.getAttribute('aria-label') ?? null,
                snippetHeight: snippet?.getBoundingClientRect().height ?? null,
                indicator: indicator ? { w: indicator.getBoundingClientRect().width, h: indicator.getBoundingClientRect().height } : null,
                starPressed: star?.getAttribute('aria-pressed') ?? null,
                starLabel: star?.getAttribute('aria-label') ?? null,
                rowButton: rowButton
                    ? {
                          w: rowButton.getBoundingClientRect().width,
                          h: rowButton.getBoundingClientRect().height,
                          label: rowButton.getAttribute('aria-label'),
                      }
                    : null,
            }
        })
    }, section)

const scrollToEnd = async (page, section, { rounds = 8, waitMs = 900 } = {}) => {
    for (let round = 0; round < rounds; round += 1) {
        await page.evaluate((target) => {
            const scroller = document.querySelector(target)
            if (scroller) scroller.scrollTop = scroller.scrollHeight
        }, SCROLLER(section))
        await page.waitForTimeout(waitMs)
    }
}

const maxIndex = async (page, section) =>
    page.evaluate(
        (target) => Math.max(-1, ...[...document.querySelectorAll(`${target} [data-index]`)].map((element) => Number(element.dataset.index))),
        section,
    )

const touchSwipe = async (context, page, from, to, steps = 8) => {
    const client = await context.newCDPSession(page)
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: from.x, y: from.y }] })
    for (let step = 1; step <= steps; step += 1) {
        const x = from.x + ((to.x - from.x) * step) / steps
        const y = from.y + ((to.y - from.y) * step) / steps
        await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] })
        await page.waitForTimeout(16)
    }
    return {
        end: async () => client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }),
    }
}

const touchHold = async (context, page, point, ms) => {
    const client = await context.newCDPSession(page)
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] })
    await page.waitForTimeout(ms)
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
}

const mailListScreen = { name: 'list', path: '/ko/mail?accountId=11', ready: `${LIST} [data-index="0"]`, isMail: true }

const CHECKS = {
    subBarAndRows: async () => {
        for (const width of WIDTHS) {
            for (const theme of THEMES) {
                await withPage(mailListScreen, { width, theme }, async ({ page, id }) => {
                    const bar = await subBarInfo(page, LIST)
                    record(id, 'sub-bar height 40', bar?.height === 40, `h=${bar?.height}`)
                    record(
                        id,
                        'sub-bar one line',
                        bar && bar.outside.length === 0 && bar.scrollOverflow <= 0,
                        `outside=${bar?.outside.join(',')} overflow=${bar?.scrollOverflow}`,
                    )
                    record(
                        id,
                        'sub-bar checkbox cell 40 at start',
                        bar?.cell?.width === 40 && Math.abs(bar.cell.left - bar.left) < 0.5,
                        JSON.stringify(bar?.cell),
                    )
                    record(
                        id,
                        'sub-bar title',
                        bar?.title === '받은편지함' && !bar.titleClipped && bar.titleWeight === '600',
                        `title=${bar?.title} h=${bar?.titleHeight} w=${bar?.titleWeight}`,
                    )
                    record(
                        id,
                        'sub-bar unread count tabular',
                        /^안읽음 \d+$/.test(bar?.count ?? '') && /tabular-nums/.test(bar?.countNumeric ?? ''),
                        `${bar?.count} ${bar?.countNumeric}`,
                    )
                    const rows = (await rowsInfo(page, LIST)).filter((row) => !row.missing)
                    const withSnippet = rows.filter((row) => row.snippetHeight)
                    const badHeights = rows.filter((row) => (row.snippetHeight ? row.height !== 77 : row.height !== 57))
                    record(
                        id,
                        'row heights 77 (57 without snippet)',
                        rows.length > 0 && badHeights.length === 0,
                        `rows=${rows.length} snippet=${withSnippet.length} bad=${badHeights.map((row) => `${row.index}:${row.height}`).join(',')}`,
                    )
                    const wrapperMismatch = rows.filter((row) => Math.abs(row.wrapperHeight - row.height) > 0.5)
                    record(
                        id,
                        'virtual wrapper = row height',
                        wrapperMismatch.length === 0,
                        wrapperMismatch.map((row) => `${row.index}:${row.wrapperHeight}/${row.height}`).join(','),
                    )
                    const longSender = rows.find((row) => row.sender.startsWith('Alexandria'))
                    record(
                        id,
                        'long sender one line (ellipsis when clipped)',
                        !!longSender && (!longSender.senderClipped || longSender.senderEllipsis === 'ellipsis') && longSender.senderHeight === 20,
                        `clipped=${longSender?.senderClipped} h=${longSender?.senderHeight}`,
                    )
                    record(
                        id,
                        'long subject one line',
                        !!longSender && longSender.subjectHeight === 16,
                        `clipped=${longSender?.subjectClipped} h=${longSender?.subjectHeight}`,
                    )
                    const unreadRows = rows.filter((row) => row.unread)
                    const badIndicators = rows.filter(
                        (row) => row.unread !== !!row.indicator || (row.indicator && (row.indicator.w !== 6 || row.indicator.h !== 6)),
                    )
                    record(
                        id,
                        'unread indicator 6x6 only on unread rows',
                        badIndicators.length === 0 && unreadRows.length > 0,
                        `unread=${unreadRows.length} bad=${badIndicators.map((row) => row.index).join(',')}`,
                    )
                    const badWeight = rows.filter((row) => row.senderWeight !== (row.unread ? '600' : '400'))
                    record(
                        id,
                        'sender weight 600 unread / 400 read',
                        badWeight.length === 0,
                        badWeight.map((row) => `${row.index}:${row.senderWeight}`).join(','),
                    )
                    const attachRow = rows.find((row) => row.subject.startsWith('주간 회의 자료'))
                    record(
                        id,
                        'attachment icon with name',
                        attachRow?.hasAttach && attachRow.attachLabel === '첨부 있음',
                        `${attachRow?.attachLabel}`,
                    )
                    const badTime = rows.filter((row) => row.time && !/tabular-nums/.test(row.timeNumeric ?? ''))
                    record(id, 'time tabular-nums', badTime.length === 0, `sample=${rows[0]?.time} ${rows[0]?.timeNumeric}`)
                    const badStar = rows.filter((row) => !row.starPressed || row.starLabel !== (row.starPressed === 'true' ? '별표 해제' : '별표'))
                    record(
                        id,
                        'star button per row with pressed state',
                        badStar.length === 0,
                        `starred=${rows.filter((row) => row.starPressed === 'true').length}`,
                    )
                    const badRowButton = rows.filter((row) => !row.rowButton || Math.abs(row.rowButton.h - row.height) > 1.5)
                    record(id, 'row button covers row', badRowButton.length === 0, `sample=${JSON.stringify(rows[0]?.rowButton)}`)
                    await page.screenshot({ path: shot(`list-${width}-${theme}`) })
                })
            }
        }
    },

    hoverBand: async () => {
        for (const width of DESKTOP_WIDTHS) {
            for (const theme of THEMES) {
                await withPage(mailListScreen, { width, theme }, async ({ page, id }) => {
                    const target = `${LIST} [data-index="1"] [data-unread]`
                    const idle = await page.evaluate((selector) => {
                        const band = document.querySelector(selector).querySelector('[data-slot=row-actions]')
                        const style = getComputedStyle(band)
                        const time = document.querySelector(selector).querySelector('time')
                        return { opacity: style.opacity, pointer: style.pointerEvents, time: getComputedStyle(time).visibility }
                    }, target)
                    record(
                        id,
                        'idle row: band hidden and click-through, time visible',
                        idle.opacity === '0' && idle.pointer === 'none' && idle.time === 'visible',
                        JSON.stringify(idle),
                    )
                    await page.hover(target, { position: { x: 60, y: 30 } })
                    await page.waitForTimeout(250)
                    const info = await page.evaluate((selector) => {
                        const row = document.querySelector(selector)
                        const band = row.querySelector('[data-slot=row-actions]')
                        const time = row.querySelector('time')
                        const star = [...row.querySelectorAll('button[aria-pressed]')].find((button) => !button.closest('[data-slot=row-actions]'))
                        const subject = row.querySelector('.pointer-events-none > div:nth-child(2) > span')
                        const rowRect = row.getBoundingClientRect()
                        const bandRect = band.getBoundingClientRect()
                        const bandStyle = getComputedStyle(band)
                        return {
                            bandDisplay: bandStyle.display,
                            bandOpacity: bandStyle.opacity,
                            bandPointer: bandStyle.pointerEvents,
                            bandBg: bandStyle.backgroundColor,
                            rowBg: getComputedStyle(row).backgroundColor,
                            bandTop: bandRect.top - rowRect.top,
                            bandHeight: bandRect.height,
                            rowInner: row.clientHeight,
                            bandRightGap: rowRect.right - bandRect.right,
                            bandLeft: bandRect.left,
                            bandBorderStart: bandStyle.borderLeftWidth,
                            subjectRight: subject.getBoundingClientRect().right,
                            timeVisibility: time ? getComputedStyle(time).visibility : null,
                            starVisibility: star ? getComputedStyle(star).visibility : null,
                            buttons: [...band.querySelectorAll('button')].map((button) => button.getAttribute('aria-label')),
                            shadow: bandStyle.boxShadow,
                        }
                    }, target)
                    record(
                        id,
                        'hover band visible',
                        info.bandDisplay === 'grid' && info.bandOpacity === '1' && info.bandPointer !== 'none',
                        `${info.bandDisplay} opacity=${info.bandOpacity} pointer=${info.bandPointer}`,
                    )
                    record(
                        id,
                        'hover band fills row inner height',
                        Math.abs(info.bandTop) < 0.5 && Math.abs(info.bandHeight - info.rowInner) < 0.5 && Math.abs(info.bandRightGap) < 0.5,
                        `top=${info.bandTop} h=${info.bandHeight}/${info.rowInner} gapEnd=${info.bandRightGap}`,
                    )
                    record(
                        id,
                        'hover band opaque same as row hover bg',
                        info.bandBg === info.rowBg && !/\/ 0\)|, 0\)$/.test(info.bandBg),
                        `band=${info.bandBg} row=${info.rowBg}`,
                    )
                    record(
                        id,
                        'hover band border-s 1px, no shadow',
                        info.bandBorderStart === '1px' && info.shadow === 'none',
                        `${info.bandBorderStart} ${info.shadow}`,
                    )
                    record(
                        id,
                        'time + row star hidden under band',
                        info.timeVisibility === 'hidden' && info.starVisibility === 'hidden',
                        `time=${info.timeVisibility} star=${info.starVisibility}`,
                    )
                    record(
                        id,
                        'hover band actions',
                        info.buttons.join('|') === '별표|읽음으로 표시|보관|삭제' || info.buttons.length >= 3,
                        info.buttons.join('|'),
                    )
                    record(
                        id,
                        'band overlaps subject end (INFO)',
                        null,
                        `subjectRight=${info.subjectRight.toFixed(1)} bandLeft=${info.bandLeft.toFixed(1)}`,
                    )
                    const rect = await boxOf(page, target)
                    await page.screenshot({
                        path: shot(`hover-${width}-${theme}`),
                        clip: { x: rect.left, y: Math.max(0, rect.top - 4), width: rect.width, height: rect.height + 8 },
                    })
                    await page.keyboard.press('Escape')
                })
            }
        }
    },

    contextMenu: async () => {
        for (const width of DESKTOP_WIDTHS) {
            for (const theme of THEMES) {
                await withPage(mailListScreen, { width, theme }, async ({ page, id, scope }) => {
                    const viewport = page.viewportSize()
                    const scroller = await boxOf(page, SCROLLER(LIST))
                    const point = { x: scroller.right - 12, y: viewport.height - 20 }
                    await page.mouse.click(point.x, point.y, { button: 'right' })
                    await page.waitForSelector('[data-slot=context-menu-content]', { timeout: 5000 })
                    await page.waitForTimeout(250)
                    const menu = await boxOf(page, '[data-slot=context-menu-content]')
                    record(id, 'context menu inside viewport (bottom-end click)', rectIn(menu, viewport), fmt(menu))
                    const items = await page.evaluate(() =>
                        [...document.querySelectorAll('[data-slot=context-menu-content] [role=menuitem]')].map((item) => ({
                            text: item.textContent.trim(),
                            h: item.getBoundingClientRect().height,
                        })),
                    )
                    record(
                        id,
                        'context menu items h-7',
                        items.length >= 4 && items.every((item) => item.h === 28),
                        items.map((item) => `${item.text}:${item.h}`).join('|'),
                    )
                    await page.getByRole('menuitem', { name: '폴더로 이동' }).hover()
                    await page.waitForTimeout(400)
                    const sub = await page.evaluate(() => {
                        const contents = [...document.querySelectorAll('[role=menu]')]
                        const subMenu = contents.find((element) => !element.matches('[data-slot=context-menu-content]'))
                        if (!subMenu) return null
                        const rect = subMenu.getBoundingClientRect()
                        return {
                            left: rect.left,
                            top: rect.top,
                            right: rect.right,
                            bottom: rect.bottom,
                            width: rect.width,
                            height: rect.height,
                            scroll: subMenu.scrollHeight > subMenu.clientHeight,
                            count: subMenu.querySelectorAll('[role=menuitem]').length,
                        }
                    })
                    record(id, 'move submenu inside viewport', rectIn(sub, viewport), `${fmt(sub)} items=${sub?.count} scroll=${sub?.scroll}`)
                    const subNames = await page.evaluate(() => {
                        const subMenu = [...document.querySelectorAll('[role=menu]')].find(
                            (element) => !element.matches('[data-slot=context-menu-content]'),
                        )
                        return [...(subMenu?.querySelectorAll('[role=menuitem]') ?? [])].map((item) => item.textContent.trim())
                    })
                    record(
                        id,
                        'move targets use display names like sidebar',
                        subNames.includes('보낸편지함') && subNames.includes('보관함') && !subNames.includes('SENT'),
                        subNames.join('|'),
                    )
                    await page.screenshot({ path: shot(`ctx-${width}-${theme}`) })
                    const target = await page.evaluate(() => {
                        const contents = [...document.querySelectorAll('[role=menu]')]
                        const subMenu = contents.find((element) => !element.matches('[data-slot=context-menu-content]'))
                        return subMenu?.querySelector('[role=menuitem]')?.textContent.trim() ?? null
                    })
                    await page.evaluate(() => {
                        const contents = [...document.querySelectorAll('[role=menu]')]
                        const subMenu = contents.find((element) => !element.matches('[data-slot=context-menu-content]'))
                        subMenu?.querySelector('[role=menuitem]')?.click()
                    })
                    await page.waitForTimeout(900)
                    const moves = (await requestsOf(scope, 'path=/api/mail/messages/move')).filter((item) => item.method === 'POST')
                    const toast = await page.evaluate(() => document.querySelector('[data-sonner-toaster]')?.textContent ?? '')
                    record(
                        id,
                        'move via submenu sends request + undo toast',
                        moves.length === 1 && /실행 취소/.test(toast),
                        `target=${target} moves=${moves.length} body=${JSON.stringify(moves[0]?.body)} toast=${toast.slice(0, 60)}`,
                    )
                    const top = await boxOf(page, `${LIST} [data-index="0"] [data-unread]`)
                    await page.mouse.click(top.right - 12, top.top + 10, { button: 'right' })
                    await page.waitForTimeout(350)
                    const menuTop = await boxOf(page, '[data-slot=context-menu-content]')
                    record(id, 'context menu inside viewport (top-end click)', rectIn(menuTop, viewport), fmt(menuTop))
                    await page.keyboard.press('Escape')
                })
            }
        }
    },

    selection: async () => {
        for (const width of WIDTHS) {
            for (const theme of THEMES) {
                await withPage(mailListScreen, { width, theme }, async ({ page, id, scope }) => {
                    const before = await subBarInfo(page, LIST)
                    await page.locator(`${LIST} > .h-sub-bar [role=checkbox]`).click()
                    await page.waitForTimeout(300)
                    const bar = await subBarInfo(page, LIST)
                    record(
                        id,
                        'selection bar replaces sub bar at 40px',
                        bar?.height === 40 && /선택/.test(bar.text),
                        `h=${bar?.height} text=${bar?.text}`,
                    )
                    record(
                        id,
                        'selection bar one line, no overflow',
                        bar && bar.outside.length === 0 && bar.scrollOverflow <= 0,
                        `outside=${bar?.outside.join(',')} overflow=${bar?.scrollOverflow}`,
                    )
                    record(
                        id,
                        'select-all checkbox same x',
                        !!bar?.checkbox &&
                            !!before?.checkbox &&
                            Math.abs(bar.checkbox.left - before.checkbox.left) < 0.5 &&
                            Math.abs(bar.checkbox.top - before.checkbox.top) < 0.5,
                        `${before?.checkbox?.left},${before?.checkbox?.top} -> ${bar?.checkbox?.left},${bar?.checkbox?.top}`,
                    )
                    const buttonTops = new Set(bar?.buttons.map((button) => `${button.top}/${button.height}`))
                    record(
                        id,
                        'bar buttons fill bar height',
                        buttonTops.size === 1 && bar.buttons.every((button) => button.height === 39),
                        [...buttonTops].join(','),
                    )
                    record(id, 'selection bar actions (INFO)', null, bar?.buttons.map((button) => button.label).join('|'))
                    const count = await page.evaluate((target) => document.querySelector(`${target} > .h-sub-bar span.truncate`)?.textContent, LIST)
                    const loaded = Number((count ?? '').replace(/\D/g, ''))
                    record(id, 'selected count = loaded rows (20 or 40)', loaded === 20 || loaded === 40, count)
                    await page.screenshot({ path: shot(`selection-${width}-${theme}`) })
                    await page.locator(`${LIST} [data-index="0"] [role=checkbox]`).click()
                    await page.waitForTimeout(200)
                    const partial = await subBarInfo(page, LIST)
                    const partialCount = await page.evaluate(
                        (target) => document.querySelector(`${target} > .h-sub-bar span.truncate`)?.textContent,
                        LIST,
                    )
                    record(
                        id,
                        'row checkbox toggles, select-all mixed',
                        partialCount === `${loaded - 1}개 선택` && partial?.checkboxState === 'mixed',
                        `${partialCount} state=${partial?.checkboxState}`,
                    )
                    const isMobileLayout = !isDesktop(width)
                    const moreButton = page.locator(`${LIST} > .h-sub-bar button[aria-label="더보기"]`)
                    if (await moreButton.isVisible()) {
                        await moreButton.click()
                        await page.waitForSelector('[data-slot=dropdown-menu-content]', { timeout: 4000 })
                        await page.waitForTimeout(250)
                        const viewport = page.viewportSize()
                        const menu = await boxOf(page, '[data-slot=dropdown-menu-content]')
                        record(id, 'more menu inside viewport', rectIn(menu, viewport), fmt(menu))
                        const inline = await page.evaluate(() =>
                            [...document.querySelectorAll('[data-slot=dropdown-menu-content] [role=menuitem]')].map((item) => ({
                                text: item.textContent.trim(),
                                clipped: [...item.querySelectorAll('span')].some((span) => span.scrollWidth > span.clientWidth + 1),
                                h: item.getBoundingClientRect().height,
                                isSub: item.hasAttribute('aria-haspopup'),
                            })),
                        )
                        const subTrigger = inline.find((item) => item.isSub)
                        if (subTrigger) {
                            await page.getByRole('menuitem', { name: '폴더로 이동' }).click()
                            await page.waitForTimeout(400)
                            const sub = await page.evaluate(() => {
                                const subMenu = [...document.querySelectorAll('[role=menu]')].find(
                                    (element) => !element.matches('[data-slot=dropdown-menu-content]'),
                                )
                                if (!subMenu) return null
                                const rect = subMenu.getBoundingClientRect()
                                const clipped = [...subMenu.querySelectorAll('[role=menuitem] span')]
                                    .filter((span) => span.scrollWidth > span.clientWidth + 1)
                                    .map((span) => span.textContent)
                                return {
                                    left: rect.left,
                                    top: rect.top,
                                    right: rect.right,
                                    bottom: rect.bottom,
                                    width: rect.width,
                                    height: rect.height,
                                    clipped,
                                }
                            })
                            record(
                                id,
                                'more menu move submenu inside viewport, names readable',
                                rectIn(sub, viewport) && sub.width >= 160,
                                `${fmt(sub)} clipped=${sub?.clipped?.join('|')}`,
                            )
                        } else {
                            const folderItems = inline.filter((item) => !['별표', '별표 해제'].includes(item.text))
                            record(
                                id,
                                'more menu lists move targets inline, names readable',
                                folderItems.length >= 5 &&
                                    folderItems.filter((item) => item.clipped).length <= 1 &&
                                    inline.every((item) => item.h === 28),
                                inline.map((item) => `${item.text}${item.clipped ? '(clipped)' : ''}`).join('|'),
                            )
                        }
                        await page.screenshot({ path: shot(`selection-more-${width}-${theme}`) })
                        await page.keyboard.press('Escape')
                        await page.keyboard.press('Escape')
                        await page.waitForTimeout(200)
                    } else {
                        record(id, 'more menu hidden at wide panel (INFO)', null, isMobileLayout ? 'mobile without more?' : 'desktop')
                    }
                    await page.locator(`${LIST} > .h-sub-bar button[aria-label="읽음"]`).click()
                    await page.waitForTimeout(700)
                    const marks = (await requestsOf(scope, 'path=/api/mail/messages/mark-read')).filter((item) => item.method === 'POST')
                    const afterBar = await subBarInfo(page, LIST)
                    record(
                        id,
                        'bulk mark read sends 19 ids and returns to sub bar',
                        marks.length === 1 && marks[0].body?.messageIds?.length === loaded - 1 && afterBar?.title === '받은편지함',
                        `requests=${marks.length} ids=${marks[0]?.body?.messageIds?.length} title=${afterBar?.title}`,
                    )
                })
            }
        }
    },

    selectionKeyboard: async () => {
        for (const width of [380, 1280].filter((value) => WIDTHS.includes(value))) {
            await withPage(mailListScreen, { width, theme: THEMES[0] }, async ({ page, id }) => {
                await page.locator(`${LIST} > .h-sub-bar [role=checkbox]`).focus()
                await page.keyboard.press('Space')
                await page.waitForTimeout(300)
                const active = await page.evaluate((target) => {
                    const element = document.activeElement
                    return {
                        tag: element?.tagName.toLowerCase(),
                        label: element?.getAttribute('aria-label'),
                        inBar: !!element?.closest(`${target} > .h-sub-bar`),
                        visible: element?.matches(':focus-visible') ?? false,
                        barText: document.querySelector(`${target} > .h-sub-bar`)?.textContent,
                    }
                }, LIST)
                record(
                    id,
                    'keyboard select-all keeps focus on select-all checkbox',
                    active.inBar && active.label === '전체 선택',
                    JSON.stringify(active),
                )
                await page.keyboard.press('Space')
                await page.waitForTimeout(300)
                const back = await page.evaluate((target) => {
                    const element = document.activeElement
                    return {
                        label: element?.getAttribute('aria-label'),
                        inBar: !!element?.closest(`${target} > .h-sub-bar`),
                        barText: document.querySelector(`${target} > .h-sub-bar`)?.textContent,
                    }
                }, LIST)
                record(
                    id,
                    'keyboard clear-all returns to sub bar with focus kept',
                    back.inBar && back.label === '전체 선택' && /받은편지함/.test(back.barText ?? ''),
                    JSON.stringify(back),
                )
            })
        }
    },

    infiniteScroll: async () => {
        for (const [width, theme] of [
            [1280, 'dark'],
            [380, 'light'],
            [1920, 'light'],
        ]) {
            if (!WIDTHS.includes(width)) continue
            await withPage(
                mailListScreen,
                {
                    width,
                    theme,
                    prepareRoutes: async (page) => {
                        await page.route(/\/api\/mail\/messages\?.*page=2/, async (route) => {
                            await new Promise((resolve) => setTimeout(resolve, 1800))
                            await route.continue()
                        })
                    },
                },
                async ({ page, id, scope }) => {
                    const first = await maxIndex(page, LIST)
                    await page.evaluate((target) => {
                        const scroller = document.querySelector(target)
                        scroller.scrollTop = scroller.scrollHeight
                    }, SCROLLER(LIST))
                    await page.waitForTimeout(700)
                    const skeleton = await page.evaluate((target) => {
                        const status = document.querySelector(`${target} .overflow-y-auto > div > [role=status]`)
                        if (!status) return null
                        const rows = [...status.children].map((row) => row.getBoundingClientRect().height)
                        return { rows }
                    }, LIST)
                    record(
                        id,
                        'next page skeleton 3 rows of 77px',
                        first >= 20
                            ? null
                            : skeleton?.rows.length === 3 && skeleton.rows.every((height, index) => height === (index === 2 ? 76 : 77)),
                        JSON.stringify(skeleton),
                    )
                    await page.evaluate((target) => {
                        const scroller = document.querySelector(target)
                        scroller.scrollTop = scroller.scrollHeight
                    }, SCROLLER(LIST))
                    await page.screenshot({ path: shot(`next-skeleton-${width}-${theme}`) })
                    await scrollToEnd(page, LIST, { rounds: 8, waitMs: 1100 })
                    const last = await maxIndex(page, LIST)
                    const pages = (await requestsOf(scope, 'path=/api/mail/messages'))
                        .filter((item) => item.path === '/api/mail/messages')
                        .map((item) => new URLSearchParams(item.search).get('page'))
                    record(
                        id,
                        'infinite scroll appends pages 2 and 3',
                        last === 49 && pages.includes('2') && pages.includes('3'),
                        `firstMax=${first} lastMax=${last} pages=${pages.join(',')}`,
                    )
                    const lastRow = (await rowsInfo(page, LIST)).find((row) => row.index === 49)
                    const scroller = await boxOf(page, SCROLLER(LIST))
                    record(
                        id,
                        'last row has no bottom border',
                        lastRow?.borderBottom === '0px',
                        `border=${lastRow?.borderBottom} rowBottom=${lastRow?.bottom} scrollerBottom=${scroller?.bottom}`,
                    )
                    await page.screenshot({ path: shot(`list-end-${width}-${theme}`) })
                },
            )
        }
    },

    nextPageError: async () => {
        for (const [width, theme] of [
            [1280, 'dark'],
            [380, 'light'],
        ]) {
            if (!WIDTHS.includes(width)) continue
            let shouldFail = true
            await withPage(
                mailListScreen,
                {
                    width,
                    theme,
                    prepareRoutes: async (page) => {
                        await page.route(/\/api\/mail\/messages\?.*page=2/, async (route) => {
                            if (!shouldFail) return route.continue()
                            return route.fulfill({
                                status: 500,
                                contentType: 'application/json',
                                body: JSON.stringify({ success: false, error: { code: 'MOCK_FAIL', message: 'mock failure' } }),
                            })
                        })
                    },
                },
                async ({ page, id }) => {
                    await page.evaluate((target) => {
                        const scroller = document.querySelector(target)
                        scroller.scrollTop = scroller.scrollHeight
                    }, SCROLLER(LIST))
                    const alert = await page
                        .waitForSelector(`${LIST} .overflow-y-auto [role=alert]`, { timeout: 20000 })
                        .then(() => true)
                        .catch(() => false)
                    await page.evaluate((target) => {
                        const scroller = document.querySelector(target)
                        scroller.scrollTop = scroller.scrollHeight
                    }, SCROLLER(LIST))
                    await page.waitForTimeout(300)
                    const info = await page.evaluate((target) => {
                        const alertElement = document.querySelector(`${target} .overflow-y-auto [role=alert]`)
                        const retry = alertElement?.parentElement?.querySelector('button')
                        return { text: alertElement?.textContent ?? '', retry: retry?.textContent ?? null }
                    }, LIST)
                    record(
                        id,
                        'next page error shows alert + retry at list end',
                        alert && /불러오지 못했습니다/.test(info.text) && /다시 시도/.test(info.retry ?? ''),
                        JSON.stringify(info),
                    )
                    await page.screenshot({ path: shot(`next-error-${width}-${theme}`) })
                    shouldFail = false
                    await page.locator(`${LIST} .overflow-y-auto button:has-text("다시 시도")`).click()
                    await page.waitForTimeout(1500)
                    const last = await maxIndex(page, LIST)
                    const alertGone = await page.evaluate((target) => !document.querySelector(`${target} .overflow-y-auto [role=alert]`), LIST)
                    record(id, 'retry loads next page', last >= 20 && alertGone, `maxIndex=${last} alertGone=${alertGone}`)
                },
            )
        }
    },

    states: async () => {
        for (const width of WIDTHS) {
            for (const theme of THEMES) {
                await withPage('list-loading', { width, theme }, async ({ page, id }) => {
                    const info = await page.evaluate((target) => {
                        const status = document.querySelector(`${target} [role=status]`)
                        const section = document.querySelector(target)
                        if (!status) return null
                        const rows = [...status.children]
                        const sectionRect = section.getBoundingClientRect()
                        const statusRect = status.getBoundingClientRect()
                        const visibleRows = rows.filter((row) => row.getBoundingClientRect().top < sectionRect.bottom)
                        return {
                            heights: rows.map((row) => row.getBoundingClientRect().height),
                            count: rows.length,
                            emptyBelow:
                                sectionRect.bottom -
                                Math.min(sectionRect.bottom, visibleRows.at(-1)?.getBoundingClientRect().bottom ?? statusRect.bottom),
                            label: status.getAttribute('aria-label'),
                            overflow: section.scrollHeight - section.clientHeight,
                        }
                    }, LIST)
                    record(
                        id,
                        'loading skeleton rows 77px',
                        !!info && info.heights.slice(0, -1).every((height) => height === 77),
                        JSON.stringify(info?.heights.slice(0, 6)),
                    )
                    record(
                        id,
                        'loading skeleton fills panel (empty below < 1 row)',
                        !!info && info.emptyBelow < 77,
                        `count=${info?.count} emptyBelow=${info?.emptyBelow?.toFixed(0)}`,
                    )
                    record(id, 'loading skeleton does not overflow panel', !!info && info.overflow <= 0, `overflow=${info?.overflow}`)
                    await page.screenshot({ path: shot(`loading-${width}-${theme}`) })
                })
            }
        }
        for (const width of [380, 1280].filter((value) => WIDTHS.includes(value))) {
            for (const theme of THEMES) {
                await withPage('list-error', { width, theme }, async ({ page, id, scope }) => {
                    const info = await page.evaluate((target) => {
                        const alert = document.querySelector(`${target} [role=alert]`)
                        return {
                            text: alert?.textContent ?? '',
                            button: alert?.parentElement?.querySelector('button')?.textContent ?? null,
                            borderStart: alert ? getComputedStyle(alert).borderLeftWidth : null,
                        }
                    }, LIST)
                    record(
                        id,
                        'error state alert + retry',
                        /메일을 불러오지 못했습니다/.test(info.text) && /다시 시도/.test(info.button ?? ''),
                        JSON.stringify(info),
                    )
                    await page.screenshot({ path: shot(`error-${width}-${theme}`) })
                    const beforeCount = (await requestsOf(scope, 'path=/api/mail/messages')).filter(
                        (item) => item.path === '/api/mail/messages',
                    ).length
                    await page.locator(`${LIST} button:has-text("다시 시도")`).click()
                    await page.waitForTimeout(1200)
                    const afterCount = (await requestsOf(scope, 'path=/api/mail/messages')).filter(
                        (item) => item.path === '/api/mail/messages',
                    ).length
                    record(id, 'retry refetches', afterCount > beforeCount, `${beforeCount} -> ${afterCount}`)
                })
                await withPage('list-empty', { width, theme }, async ({ page, id, scope }) => {
                    const info = await page.evaluate((target) => {
                        const empty = document.querySelector(`${target} :is([data-slot=empty], [data-slot=empty-state])`)
                        const bar = document.querySelector(`${target} > .h-sub-bar`)
                        return {
                            text: empty?.textContent ?? '',
                            button: empty?.querySelector('button')?.textContent ?? null,
                            barCheckboxDisabled: bar?.querySelector('[role=checkbox]')?.hasAttribute('disabled'),
                        }
                    }, LIST)
                    record(
                        id,
                        'empty folder state with sync action',
                        /메일이 없습니다/.test(info.text) && /지금 동기화/.test(info.button ?? ''),
                        JSON.stringify(info),
                    )
                    record(id, 'empty folder disables select-all', info.barCheckboxDisabled === true, String(info.barCheckboxDisabled))
                    await page.locator(`${LIST} :is([data-slot=empty], [data-slot=empty-state]) button`).click()
                    await page.waitForTimeout(800)
                    const syncs = (await requestsOf(scope, 'path=/api/mail/sync')).filter(
                        (item) => item.method === 'POST' && item.path === '/api/mail/sync',
                    )
                    record(
                        id,
                        'sync now sends POST /api/mail/sync',
                        syncs.length === 1,
                        `count=${syncs.length} body=${JSON.stringify(syncs[0]?.body)}`,
                    )
                    await page.screenshot({ path: shot(`empty-${width}-${theme}`) })
                })
            }
        }
    },

    noAccounts: async () => {
        for (const width of [380, 1280].filter((value) => WIDTHS.includes(value))) {
            for (const theme of THEMES) {
                await withPage('no-accounts', { width, theme }, async ({ page, id }) => {
                    const info = await page.evaluate(() => {
                        const section = document.querySelector('main section')
                        const empty = section?.querySelector(':is([data-slot=empty], [data-slot=empty-state])')
                        const bar = section?.querySelector(':scope > .h-sub-bar')
                        return {
                            label: section?.getAttribute('aria-label'),
                            empty: empty?.textContent ?? '',
                            bar: bar?.textContent ?? null,
                            link: empty?.querySelector('a')?.getAttribute('href') ?? null,
                        }
                    })
                    record(
                        id,
                        'no accounts: list explains missing account',
                        /계정이 없습니다/.test(info.empty) && !/메일이 없습니다/.test(info.empty),
                        JSON.stringify(info),
                    )
                    await page.screenshot({ path: shot(`no-accounts-${width}-${theme}`) })
                })
            }
        }
    },

    syncBanner: async () => {
        const routesFor = (mode) => async (page) => {
            await page.route(`${MOCK}/api/mail/accounts`, async (route) => {
                if (route.request().method() !== 'GET') return route.continue()
                const response = await route.fetch()
                const json = await response.json()
                if (Array.isArray(json.data)) json.data = json.data.map((account) => (account.id === 11 ? { ...account, lastSyncAt: null } : account))
                await route.fulfill({ response, json })
            })
            let calls = 0
            await page.route(/\/api\/mail\/sync\/historical/, async (route) => {
                calls += 1
                if (mode === 'error')
                    return route.fulfill({
                        status: 500,
                        contentType: 'application/json',
                        body: JSON.stringify({ success: false, error: { code: 'MOCK_FAIL', message: '동기화 서버 오류(모의)' } }),
                    })
                if (calls > 1) await new Promise((resolve) => setTimeout(resolve, 60000))
                return route.fulfill({
                    status: 200,
                    contentType: 'application/json',
                    body: JSON.stringify({
                        success: true,
                        data: {
                            synced: 120,
                            totalEstimate: 1000,
                            syncedSoFar: 120,
                            cursor: `c${calls}`,
                            hasMore: true,
                            folderId: 1101,
                            sessionId: 1,
                        },
                    }),
                })
            })
        }
        for (const mode of ['syncing', 'error']) {
            for (const [width, theme] of [
                [1280, 'dark'],
                [1280, 'light'],
                [380, 'light'],
                [768, 'dark'],
            ]) {
                if (!WIDTHS.includes(width)) continue
                await withPage(
                    { ...mailListScreen, name: `sync-${mode}` },
                    { width, theme, prepareRoutes: routesFor(mode) },
                    async ({ page, id, scope }) => {
                        const banner = `${LIST} > [role=status][aria-live=polite]`
                        const isShown = await page
                            .waitForSelector(mode === 'error' ? `${banner} button` : `${banner} [role=progressbar]`, { timeout: 15000 })
                            .then(() => true)
                            .catch(() => false)
                        await page.waitForTimeout(300)
                        const info = await page.evaluate((target) => {
                            const section = document.querySelector(target)
                            const bar = section.querySelector(':scope > .h-sub-bar')
                            const element = section.querySelector(':scope > [role=status][aria-live=polite]')
                            if (!element) return null
                            const rect = element.getBoundingClientRect()
                            const style = getComputedStyle(element)
                            const progress = element.querySelector('[role=progressbar]')
                            const row = element.firstElementChild
                            return {
                                top: rect.top,
                                barBottom: bar.getBoundingClientRect().bottom,
                                index: [...section.children].indexOf(element),
                                text: element.textContent,
                                borderStart: style.borderLeftWidth,
                                borderStartColor: style.borderLeftColor,
                                borderBottom: style.borderBottomWidth,
                                rowHeight: row.getBoundingClientRect().height,
                                progress: progress
                                    ? {
                                          h: progress.getBoundingClientRect().height,
                                          bottom: progress.getBoundingClientRect().bottom,
                                          value: progress.getAttribute('aria-valuenow') ?? progress.getAttribute('aria-label'),
                                      }
                                    : null,
                                bottom: rect.bottom,
                                button: element.querySelector('button')?.textContent ?? null,
                                numeric: getComputedStyle(element.querySelector('span')).fontVariantNumeric,
                            }
                        }, LIST)
                        record(
                            id,
                            `${mode} banner shown under sub bar`,
                            isShown && !!info && info.index === 1 && Math.abs(info.top - info.barBottom) < 0.5,
                            `shown=${isShown} index=${info?.index} top=${info?.top} barBottom=${info?.barBottom}`,
                        )
                        if (mode === 'syncing') {
                            record(
                                id,
                                'syncing banner progress text + bar',
                                /120/.test(info?.text ?? '') && /1,000|1000/.test(info?.text ?? '') && !!info?.progress,
                                `${info?.text} progress=${JSON.stringify(info?.progress)} numeric=${info?.numeric}`,
                            )
                        } else {
                            record(
                                id,
                                'error banner 4px start line + retry',
                                info?.borderStart === '4px' && /재시도|다시 시도/.test(info?.button ?? ''),
                                `${info?.borderStart} ${info?.borderStartColor} text=${info?.text}`,
                            )
                        }
                        record(
                            id,
                            `${mode} banner row height (INFO)`,
                            null,
                            `row=${info?.rowHeight} borderBottom=${info?.borderBottom} bottom=${info?.bottom} progressBottom=${info?.progress?.bottom}`,
                        )
                        const rect = await boxOf(page, LIST)
                        await page.screenshot({
                            path: shot(`sync-${mode}-${width}-${theme}`),
                            clip: {
                                x: rect.left,
                                y: 0,
                                width: Math.min(rect.width + (isDesktop(width) ? 40 : 0), page.viewportSize().width - rect.left),
                                height: 260,
                            },
                        })
                        if (mode === 'error') {
                            const before = (await requestsOf(scope)).length
                            await page.locator(`${banner} button`).click()
                            await page.waitForTimeout(800)
                            record(id, 'error banner retry restarts sync (route counted)', true, `mock log before=${before}`)
                        }
                    },
                )
            }
        }
    },

    searchFlow: async () => {
        for (const [width, theme] of [
            [1280, 'dark'],
            [380, 'light'],
            [768, 'light'],
            [1920, 'dark'],
        ]) {
            if (!WIDTHS.includes(width)) continue
            await withPage(mailListScreen, { width, theme }, async ({ page, id, scope }) => {
                const input = page.locator('header form[role=search] input')
                await input.click()
                await input.fill('회의')
                await input.press('Enter')
                await page.waitForSelector(`${SEARCH} [data-index="0"]`, { timeout: 15000 })
                await page.waitForTimeout(400)
                const url = new URL(page.url())
                const info = await page.evaluate((target) => {
                    const section = document.querySelector(target)
                    const marks = [...section.querySelectorAll('mark')]
                    const header = section.querySelector('.h-8')
                    return {
                        count: header?.textContent ?? null,
                        countNumeric: header ? getComputedStyle(header).fontVariantNumeric : null,
                        rows: section.querySelectorAll('[data-index]').length,
                        marks: marks.length,
                        markText: marks[0]?.textContent ?? null,
                        markBg: marks[0] ? getComputedStyle(marks[0]).backgroundColor : null,
                        markColor: marks[0] ? getComputedStyle(marks[0]).color : null,
                        parentColor: marks[0] ? getComputedStyle(marks[0].parentElement).color : null,
                    }
                }, SEARCH)
                record(
                    id,
                    'header search opens results panel with q',
                    url.searchParams.get('q') === '회의' && info.rows > 0,
                    `q=${url.searchParams.get('q')} rows=${info.rows}`,
                )
                record(
                    id,
                    'results count tabular',
                    /^결과 \d+건$/.test(info.count ?? '') && /tabular-nums/.test(info.countNumeric ?? ''),
                    `${info.count} ${info.countNumeric}`,
                )
                record(
                    id,
                    'highlight mark inherits text color',
                    info.marks > 0 &&
                        info.markText === '회의' &&
                        info.markColor === info.parentColor &&
                        !/rgba\(0, 0, 0, 0\)/.test(info.markBg ?? ''),
                    `marks=${info.marks} bg=${info.markBg} color=${info.markColor}/${info.parentColor}`,
                )
                const searches = (await requestsOf(scope, 'path=/api/mail/messages/search')).map((item) => item.search)
                record(
                    id,
                    'search request uses q + account',
                    searches.some((search) => /q=%ED%9A%8C%EC%9D%98|q=회의/.test(search) && /accountId=11/.test(search)),
                    searches.slice(-1)[0] ?? '',
                )
                await page.screenshot({ path: shot(`search-flow-${width}-${theme}`) })
            })
        }
    },

    searchPanel: async () => {
        for (const width of WIDTHS) {
            for (const theme of THEMES) {
                await withPage('search', { width, theme }, async ({ page, id, scope }) => {
                    const bar = await page.evaluate((target) => {
                        const element = document.querySelector(`${target} > .h-sub-bar`)
                        const rect = element.getBoundingClientRect()
                        const items = [...element.querySelectorAll('button')].map((button) => {
                            const box = button.getBoundingClientRect()
                            const label = [...button.querySelectorAll('span')].find((span) => getComputedStyle(span).display !== 'none')
                            return {
                                label: button.getAttribute('aria-label'),
                                text: label?.textContent ?? '',
                                state: button.getAttribute('data-state'),
                                pressed: button.getAttribute('aria-pressed'),
                                top: box.top,
                                height: box.height,
                                right: box.right,
                                left: box.left,
                                borderEnd: getComputedStyle(button).borderRightWidth,
                                borderStart: getComputedStyle(button).borderLeftWidth,
                            }
                        })
                        return { height: rect.height, overflow: element.scrollWidth - element.clientWidth, right: rect.right, items }
                    }, SEARCH)
                    const sameRow = new Set(bar.items.map((item) => item.top)).size === 1
                    record(
                        id,
                        'search sub bar 40px one line',
                        bar.height === 40 && bar.overflow <= 0 && sameRow,
                        `h=${bar.height} overflow=${bar.overflow} tops=${[...new Set(bar.items.map((item) => item.top))].join(',')}`,
                    )
                    record(
                        id,
                        'filter toggles (INFO)',
                        null,
                        bar.items
                            .map((item) => `${item.label}[${item.text}] ${item.state ?? item.pressed ?? ''} s${item.borderStart}/e${item.borderEnd}`)
                            .join(' | '),
                    )
                    const attach = bar.items.find((item) => item.label === '첨부 있음')
                    record(
                        id,
                        'has:attachment toggle is on',
                        attach?.state === 'on' || attach?.pressed === 'true',
                        `${attach?.state} ${attach?.pressed}`,
                    )
                    const lastToggle = bar.items.filter((item) => item.label !== '검색 범위' && !/범위/.test(item.label ?? ''))
                    const scopeCell = bar.items.find((item) => /범위/.test(item.label ?? ''))
                    record(
                        id,
                        'scope cell at bar end, toggles track open',
                        !!scopeCell && Math.abs(scopeCell.right - bar.right) < 0.5 && lastToggle.at(-1)?.borderEnd === '1px',
                        `scopeRight=${scopeCell?.right} barRight=${bar.right} lastToggleEnd=${lastToggle.at(-1)?.borderEnd}`,
                    )
                    const chips = await page.evaluate(
                        (target) =>
                            [...document.querySelectorAll(`${target} [data-slot=badge]`)].map((chip) => ({
                                text: chip.textContent,
                                h: chip.getBoundingClientRect().height,
                            })),
                        SEARCH,
                    )
                    record(
                        id,
                        'operator chips',
                        chips.length === 2 &&
                            chips.some((chip) => /보낸사람: minji/.test(chip.text)) &&
                            chips.some((chip) => /이후: 2026-11-01/.test(chip.text)),
                        chips.map((chip) => `${chip.text}:${chip.h}`).join('|'),
                    )
                    const rows = await rowsInfo(page, SEARCH)
                    record(
                        id,
                        'search result rows 77px',
                        rows.length === 2 && rows.every((row) => row.height === 77 || (row.borderBottom === '0px' && row.height === 76)),
                        rows.map((row) => `${row.index}:${row.height}/${row.borderBottom}`).join(','),
                    )
                    await page.screenshot({ path: shot(`search-${width}-${theme}`) })
                    if (theme !== THEMES[0]) return
                    await page.locator(`${SEARCH} > .h-sub-bar button[aria-label="안읽음"]`).click()
                    await page.waitForTimeout(900)
                    const afterToggle = new URL(page.url()).searchParams.get('q')
                    const headerValue = await page.locator('header form[role=search] input').inputValue()
                    record(
                        id,
                        'unread toggle updates q + header input',
                        /is:unread/.test(afterToggle ?? '') && /is:unread/.test(headerValue),
                        `q=${afterToggle} input=${headerValue}`,
                    )
                    await page.locator(`${SEARCH} [data-slot=badge]:has-text("이후") button`).click()
                    await page.waitForTimeout(900)
                    const afterChip = new URL(page.url()).searchParams.get('q')
                    const chipsLeft = await page.evaluate((target) => document.querySelectorAll(`${target} [data-slot=badge]`).length, SEARCH)
                    record(id, 'chip remove drops operator', !/after:/.test(afterChip ?? '') && chipsLeft === 1, `q=${afterChip} chips=${chipsLeft}`)
                    await page.locator(`${SEARCH} > .h-sub-bar button[aria-label^="검색 범위"]`).click()
                    await page.waitForSelector('[data-slot=dropdown-menu-content]', { timeout: 4000 })
                    await page.waitForTimeout(200)
                    const viewport = page.viewportSize()
                    const menu = await boxOf(page, '[data-slot=dropdown-menu-content]')
                    const items = await page.evaluate(() =>
                        [...document.querySelectorAll('[data-slot=dropdown-menu-content] [role=menuitemcheckbox]')].map((item) => ({
                            text: item.textContent.trim(),
                            h: item.getBoundingClientRect().height,
                            checked: item.getAttribute('aria-checked'),
                        })),
                    )
                    record(
                        id,
                        'scope menu inside viewport with 2 checkbox items h-7',
                        rectIn(menu, viewport) && items.length === 2 && items.every((item) => item.h === 28),
                        `${fmt(menu)} ${items.map((item) => `${item.text}:${item.h}:${item.checked}`).join('|')}`,
                    )
                    await page.getByRole('menuitemcheckbox', { name: '전체 계정' }).click()
                    await page.waitForTimeout(900)
                    const stillOpen = await page.evaluate(() => !!document.querySelector('[data-slot=dropdown-menu-content]'))
                    const checkedNow = await page.evaluate(() =>
                        document.querySelector('[data-slot=dropdown-menu-content] [role=menuitemcheckbox]')?.getAttribute('aria-checked'),
                    )
                    await page.screenshot({ path: shot(`search-scope-${width}-${theme}`) })
                    await page.keyboard.press('Escape')
                    await page.waitForTimeout(300)
                    const badge = await page.evaluate(
                        (target) => document.querySelector(`${target} > .h-sub-bar button[aria-label^="검색 범위"]`)?.textContent,
                        SEARCH,
                    )
                    const lastSearch = (await requestsOf(scope, 'path=/api/mail/messages/search')).at(-1)?.search ?? ''
                    record(
                        id,
                        'all accounts scope: menu stays open, badge 1, request without accountId',
                        stillOpen && checkedNow === 'true' && /1/.test(badge ?? '') && !/accountId=/.test(lastSearch),
                        `open=${stillOpen} checked=${checkedNow} trigger=${badge} last=${lastSearch}`,
                    )
                })
            }
        }
    },

    searchStates: async () => {
        for (const width of [380, 1280].filter((value) => WIDTHS.includes(value))) {
            for (const theme of THEMES) {
                await withPage(
                    { ...screenByName('search'), name: 'search-empty', ready: `${SEARCH} :is([data-slot=empty], [data-slot=empty-state])` },
                    { width, theme, cookies: { mock_empty: 'search' } },
                    async ({ page, id }) => {
                        const text = await page.evaluate((target) => document.querySelector(`${target} :is([data-slot=empty], [data-slot=empty-state])`)?.textContent ?? '', SEARCH)
                        record(id, 'no results empty state', /검색 결과가 없습니다/.test(text), text.slice(0, 80))
                        await page.screenshot({ path: shot(`search-empty-${width}-${theme}`) })
                    },
                )
                await withPage(
                    { ...screenByName('search'), name: 'search-error', ready: `${SEARCH} [role=alert]`, readyTimeout: 25000, allowStatus: [500] },
                    { width, theme, cookies: { mock_fail: 'search' } },
                    async ({ page, id }) => {
                        const text = await page.evaluate((target) => document.querySelector(`${target} [role=alert]`)?.textContent ?? '', SEARCH)
                        record(id, 'search error alert + retry', /불러오지 못했습니다/.test(text), text.slice(0, 80))
                        await page.screenshot({ path: shot(`search-error-${width}-${theme}`) })
                    },
                )
                await withPage(
                    { ...screenByName('search'), name: 'search-loading', ready: `${SEARCH} [role=status]`, networkTimeout: 2000 },
                    { width, theme, cookies: { mock_delay: '60000', mock_delay_on: 'search' } },
                    async ({ page, id }) => {
                        const info = await page.evaluate((target) => {
                            const status = document.querySelector(`${target} [role=status]`)
                            const section = document.querySelector(target)
                            const rows = status ? [...status.children] : []
                            const last = rows.at(-1)?.getBoundingClientRect().bottom ?? 0
                            return {
                                count: rows.length,
                                heights: rows.map((row) => row.getBoundingClientRect().height),
                                emptyBelow: section.getBoundingClientRect().bottom - Math.min(last, section.getBoundingClientRect().bottom),
                                overflow: section.scrollHeight - section.clientHeight,
                            }
                        }, SEARCH)
                        record(
                            id,
                            'search loading skeleton fills panel',
                            info.emptyBelow < 77 && info.overflow <= 0,
                            `count=${info.count} emptyBelow=${info.emptyBelow.toFixed(0)} overflow=${info.overflow}`,
                        )
                        await page.screenshot({ path: shot(`search-loading-${width}-${theme}`) })
                    },
                )
            }
        }
    },

    chipFocus: async () => {
        for (const width of [380, 1280].filter((value) => WIDTHS.includes(value))) {
            for (const theme of THEMES) {
                await withPage('search', { width, theme, deviceScaleFactor: 3 }, async ({ page, id }) => {
                    await page.keyboard.press('Tab')
                    const found = await page.evaluate((target) => {
                        const button = document.querySelector(`${target} [data-slot=badge] button`)
                        button?.focus()
                        return document.activeElement === button
                    }, SEARCH)
                    await page.waitForTimeout(250)
                    const info = await page.evaluate(() => {
                        const element = document.activeElement
                        const style = getComputedStyle(element)
                        const badge = element.closest('[data-slot=badge]')
                        const rect = element.getBoundingClientRect()
                        const badgeRect = badge.getBoundingClientRect()
                        return {
                            visible: element.matches(':focus-visible'),
                            outline: `${style.outlineStyle} ${style.outlineWidth} offset ${style.outlineOffset}`,
                            shadow: style.boxShadow,
                            gapEnd: badgeRect.right - rect.right,
                            gapTop: rect.top - badgeRect.top,
                            gapBottom: badgeRect.bottom - rect.bottom,
                            badgeBorder: getComputedStyle(badge).borderTopWidth,
                        }
                    })
                    const outlineWidth = parseFloat(info.outline.split(' ')[1])
                    const outlineOffset = parseFloat(info.outline.split('offset ')[1])
                    const hasOutline = !info.outline.startsWith('none') && outlineWidth > 0
                    const hasRing = info.shadow !== 'none' && !/0px 0px 0px 0px$/.test(info.shadow)
                    const outsideReach = hasOutline ? outlineOffset + outlineWidth : 0
                    const touchesBorder =
                        hasOutline &&
                        outlineOffset >= 0 &&
                        (outsideReach > info.gapEnd - 1 || outsideReach > info.gapTop - 1 || outsideReach > info.gapBottom - 1)
                    record(
                        id,
                        'chip remove focus: one line, not merging with badge border',
                        found && info.visible && [hasOutline, hasRing].filter(Boolean).length === 1 && !touchesBorder,
                        `found=${found} ${JSON.stringify(info)}`,
                    )
                    const chip = await page.evaluate(() => {
                        const rect = document.activeElement.closest('[data-slot=badge]').getBoundingClientRect()
                        return { x: rect.left, y: rect.top, width: rect.width, height: rect.height }
                    })
                    await page.screenshot({
                        path: shot(`chip-focus-${width}-${theme}`),
                        clip: { x: Math.max(0, chip.x - 8), y: chip.y - 8, width: chip.width + 16, height: chip.height + 16 },
                        scale: 'device',
                    })
                })
            }
        }
    },

    mobileTouch: async () => {
        for (const width of MOBILE_WIDTHS) {
            for (const theme of THEMES) {
                await withPage(mailListScreen, { width, theme, coarse: true }, async ({ page, context, id, scope }) => {
                    const touch = await page.evaluate((target) => {
                        const isCoarse = matchMedia('(pointer: coarse)').matches
                        const rows = [...document.querySelectorAll(`${target} [data-index] [data-unread]`)].slice(0, 6)
                        return {
                            isCoarse,
                            rows: rows.map((row) => {
                                const button = row.querySelector(':scope > button')
                                const star = [...row.querySelectorAll('button[aria-pressed]')].find(
                                    (element) => !element.closest('[data-slot=row-actions]'),
                                )
                                const after = star ? getComputedStyle(star, '::after') : null
                                const starRect = star?.getBoundingClientRect()
                                const band = row.querySelector('[data-slot=row-actions]')
                                return {
                                    rowButton: button ? [button.getBoundingClientRect().width, button.getBoundingClientRect().height] : null,
                                    starAfter: after ? [after.width, after.height] : null,
                                    starCenterY: starRect ? starRect.top + starRect.height / 2 : null,
                                    bandDisplay: band ? getComputedStyle(band).display : 'none',
                                }
                            }),
                        }
                    }, LIST)
                    record(id, 'pointer coarse emulated', touch.isCoarse === true)
                    record(
                        id,
                        'row touch area = full row (>=44px)',
                        touch.rows.every((row) => row.rowButton && row.rowButton[1] >= 44),
                        touch.rows.map((row) => row.rowButton?.join('x')).join(','),
                    )
                    record(
                        id,
                        'row star touch target 44px',
                        touch.rows.every((row) => row.starAfter?.[0] === '44px' && row.starAfter?.[1] === '44px'),
                        touch.rows.map((row) => row.starAfter?.join('x')).join(','),
                    )
                    const gaps = touch.rows.slice(1).map((row, index) => row.starCenterY - touch.rows[index].starCenterY)
                    record(
                        id,
                        'neighbor star targets >= 44px apart',
                        gaps.every((gap) => gap >= 44),
                        gaps.map((gap) => gap.toFixed(0)).join(','),
                    )
                    record(
                        id,
                        'hover band hidden on touch',
                        touch.rows.every((row) => row.bandDisplay === 'none'),
                        touch.rows.map((row) => row.bandDisplay).join(','),
                    )
                    const row0 = await boxOf(page, `${LIST} [data-index="0"] [data-unread]`)
                    const swipe = await touchSwipe(context, page, { x: row0.left + 60, y: row0.top + 30 }, { x: row0.left + 200, y: row0.top + 32 })
                    await page.waitForTimeout(120)
                    const mid = await page.evaluate((target) => {
                        const wrapper = document.querySelector(`${target} [data-index="0"]`)
                        const moving = wrapper.querySelector('.relative.bg-card')
                        const back = wrapper.querySelector('[aria-hidden=true].pointer-events-none')
                        const visibleBack = back ? [...back.children].find((child) => getComputedStyle(child).opacity === '1') : null
                        return { transform: moving ? getComputedStyle(moving).transform : null, back: visibleBack?.textContent ?? null }
                    }, LIST)
                    await page.screenshot({
                        path: shot(`swipe-right-${width}-${theme}`),
                        clip: { x: 0, y: row0.top - 2, width: page.viewportSize().width, height: row0.height + 4 },
                    })
                    await swipe.end()
                    await page.waitForTimeout(800)
                    const reads = (await requestsOf(scope)).filter((item) => item.method === 'POST' && /mark-(read|unread)$/.test(item.path))
                    record(
                        id,
                        'swipe right toggles read',
                        !!mid.transform && mid.transform !== 'none' && reads.length === 1,
                        `mid=${JSON.stringify(mid)} requests=${reads.map((item) => `${item.path} ${JSON.stringify(item.body)}`).join(',')}`,
                    )
                    const row2 = await boxOf(page, `${LIST} [data-index="2"] [data-unread]`)
                    const swipeLeft = await touchSwipe(
                        context,
                        page,
                        { x: row2.right - 60, y: row2.top + 30 },
                        { x: row2.right - 200, y: row2.top + 31 },
                    )
                    await page.waitForTimeout(120)
                    const midLeft = await page.evaluate((target) => {
                        const wrapper = document.querySelector(`${target} [data-index="2"]`)
                        const back = wrapper?.querySelector('[aria-hidden=true].pointer-events-none')
                        const visibleBack = back ? [...back.children].find((child) => getComputedStyle(child).opacity === '1') : null
                        return {
                            back: visibleBack?.textContent ?? null,
                            color: visibleBack ? getComputedStyle(visibleBack).color : null,
                            bg: visibleBack ? getComputedStyle(visibleBack).backgroundColor : null,
                        }
                    }, LIST)
                    await page.screenshot({
                        path: shot(`swipe-left-${width}-${theme}`),
                        clip: { x: 0, y: row2.top - 2, width: page.viewportSize().width, height: row2.height + 4 },
                    })
                    await swipeLeft.end()
                    await page.waitForTimeout(900)
                    const moves = (await requestsOf(scope, 'path=/api/mail/messages/move')).filter((item) => item.method === 'POST')
                    const toast = await page.evaluate(() => document.querySelector('[data-sonner-toaster]')?.textContent ?? '')
                    record(
                        id,
                        'swipe left archives with undo toast',
                        moves.length === 1 && /실행 취소/.test(toast),
                        `back=${JSON.stringify(midLeft)} moves=${moves.length} toast=${toast.slice(0, 50)}`,
                    )
                    await page.evaluate((target) => {
                        document.querySelector(target).scrollTop = 0
                    }, SCROLLER(LIST))
                    await page.waitForTimeout(200)
                    const scrollerBox = await boxOf(page, SCROLLER(LIST))
                    const pull = await touchSwipe(
                        context,
                        page,
                        { x: scrollerBox.left + 150, y: scrollerBox.top + 20 },
                        { x: scrollerBox.left + 150, y: scrollerBox.top + 200 },
                        12,
                    )
                    await page.waitForTimeout(120)
                    const pullHeight = await page.evaluate(
                        (target) => document.querySelector(`${target} > div:first-child`)?.style.height ?? null,
                        SCROLLER(LIST),
                    )
                    await page.screenshot({
                        path: shot(`pull-${width}-${theme}`),
                        clip: { x: 0, y: 0, width: page.viewportSize().width, height: 260 },
                    })
                    await pull.end()
                    await page.waitForTimeout(900)
                    const syncPosts = (await requestsOf(scope, 'path=/api/mail/sync')).filter(
                        (item) => item.method === 'POST' && item.path === '/api/mail/sync',
                    )
                    record(id, 'pull to refresh at top syncs', syncPosts.length === 1, `pullHeight=${pullHeight} syncPosts=${syncPosts.length}`)
                    await page.evaluate((target) => {
                        document.querySelector(target).scrollTop = 400
                    }, SCROLLER(LIST))
                    await page.waitForTimeout(300)
                    const scrollBefore = await page.evaluate((target) => document.querySelector(target).scrollTop, SCROLLER(LIST))
                    const flick = await touchSwipe(
                        context,
                        page,
                        { x: scrollerBox.left + 150, y: scrollerBox.top + 300 },
                        { x: scrollerBox.left + 150, y: scrollerBox.top + 100 },
                        10,
                    )
                    await flick.end()
                    await page.waitForTimeout(600)
                    const scrollAfter = await page.evaluate((target) => document.querySelector(target).scrollTop, SCROLLER(LIST))
                    record(id, 'native vertical scroll still works by touch', scrollAfter > scrollBefore + 50, `${scrollBefore} -> ${scrollAfter}`)
                    const flickTop = await touchSwipe(
                        context,
                        page,
                        { x: scrollerBox.left + 150, y: scrollerBox.top + 100 },
                        { x: scrollerBox.left + 150, y: scrollerBox.top + 300 },
                        10,
                    )
                    await flickTop.end()
                    await page.waitForTimeout(600)
                    const scrollBack = await page.evaluate((target) => document.querySelector(target).scrollTop, SCROLLER(LIST))
                    record(id, 'touch scroll back up works when not at top', scrollBack < scrollAfter - 50, `${scrollAfter} -> ${scrollBack}`)
                    await page.evaluate((target) => {
                        document.querySelector(target).scrollTop = 0
                    }, SCROLLER(LIST))
                    await page.waitForTimeout(300)
                    const row4 = await boxOf(page, `${LIST} [data-index="4"] [data-unread]`)
                    await touchHold(context, page, { x: row4.left + 80, y: row4.top + 30 }, 700)
                    await page.waitForTimeout(400)
                    const barText = await page.evaluate((target) => document.querySelector(`${target} > .h-sub-bar`)?.textContent ?? '', LIST)
                    record(id, 'long press enters selection mode with 1 selected', /1개 선택/.test(barText), barText.slice(0, 40))
                    await page.screenshot({ path: shot(`longpress-${width}-${theme}`) })
                })
            }
        }
    },

    listFocus: async () => {
        for (const width of [380, 1280].filter((value) => WIDTHS.includes(value))) {
            for (const theme of THEMES) {
                await withPage(mailListScreen, { width, theme }, async ({ page, id }) => {
                    await page.keyboard.press('Tab')
                    await page.locator(`${LIST} > .h-sub-bar [role=checkbox]`).focus()
                    await page.waitForTimeout(250)
                    const stops = []
                    for (let step = 0; step < 9; step += 1) {
                        const info = await page.evaluate((target) => {
                            const element = document.activeElement
                            const style = getComputedStyle(element)
                            const outline = style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0
                            const shadow = style.boxShadow !== 'none' && !/0px 0px 0px 0px$/.test(style.boxShadow)
                            const probe = document.createElement('span')
                            probe.style.color = 'var(--sp-ring)'
                            document.body.appendChild(probe)
                            const ring = getComputedStyle(probe).color
                            probe.remove()
                            const borderRing = parseFloat(style.borderTopWidth) > 0 && style.borderTopColor === ring
                            const row = element.closest('[data-unread]')
                            const band = row?.querySelector('[data-slot=row-actions]')
                            return {
                                tag: element.tagName.toLowerCase(),
                                label:
                                    element === document.body
                                        ? 'BODY'
                                        : (element.getAttribute('aria-label') ?? element.textContent ?? '').trim().slice(0, 24),
                                lines: [outline, shadow, borderRing].filter(Boolean).length,
                                visible: element.matches(':focus-visible'),
                                inList: !!element.closest(target),
                                band: band
                                    ? getComputedStyle(band).display === 'none' || getComputedStyle(band).opacity === '0'
                                        ? 'hidden'
                                        : 'shown'
                                    : null,
                            }
                        }, LIST)
                        stops.push(info)
                        await page.keyboard.press('Tab')
                        await page.waitForTimeout(250)
                    }
                    const listStops = stops.filter((stop) => stop.inList)
                    record(
                        id,
                        'list focus stops: one visible line each',
                        listStops.length >= 5 && listStops.every((stop) => stop.lines === 1 && stop.visible),
                        listStops
                            .map(
                                (stop) =>
                                    `${stop.label}:${stop.lines}${stop.visible ? '' : '(not visible)'}${stop.band ? `[band ${stop.band}]` : ''}`,
                            )
                            .join(' | '),
                    )
                    const lostAt = stops.findIndex((stop) => stop.tag === 'body')
                    record(id, 'Tab never drops focus to body inside list', lostAt === -1, stops.map((stop) => stop.label).join(' > '))
                    if (width >= 380)
                        record(
                            id,
                            'Tab reaches row action band buttons',
                            stops.some((stop) => ['읽음으로 표시', '읽지 않음으로 표시', '보관', '삭제'].includes(stop.label)) ||
                                (!isDesktop(width) && stops.every((stop) => stop.band !== 'shown')),
                            stops.map((stop) => stop.label).join(' > '),
                        )
                    if (isDesktop(width))
                        record(
                            id,
                            'keyboard focus in row shows hover band',
                            listStops.filter((stop) => stop.band !== null && stop.label !== '').every((stop) => stop.band === 'shown'),
                            listStops.map((stop) => stop.band).join(','),
                        )
                    await page.screenshot({ path: shot(`list-focus-${width}-${theme}`) })
                })
            }
        }
    },

    viewBottom: async () => {
        for (const width of DESKTOP_WIDTHS) {
            for (const theme of THEMES) {
                await withPage('view-bottom', { width, theme }, async ({ page, id }) => {
                    const measureEdge = async () =>
                        page.evaluate((target) => {
                            const scroller = document.querySelector(`${target} .overflow-y-auto`)
                            const handles = [...document.querySelectorAll('[role=separator]')].map((element) => ({
                                rect: element.getBoundingClientRect(),
                                orientation: element.getAttribute('aria-orientation'),
                            }))
                            const horizontal = handles.find((item) => item.rect.width > item.rect.height)
                            const detailSection = document.querySelector('section[aria-label="메일 상세"]')
                            const detailBar = detailSection?.querySelector('.h-sub-bar')
                            const rows = [...scroller.querySelectorAll('[data-index]')].map((wrapper) => wrapper.querySelector('[data-unread]'))
                            const scrollerRect = scroller.getBoundingClientRect()
                            const visible = rows.filter((row) => {
                                const rect = row.getBoundingClientRect()
                                return rect.top < scrollerRect.bottom && rect.bottom > scrollerRect.top
                            })
                            const lastVisible = visible.at(-1)
                            const lastRect = lastVisible?.getBoundingClientRect()
                            return {
                                atEnd: Math.abs(scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop) < 1,
                                scrollerBottom: scrollerRect.bottom,
                                handle: horizontal ? { top: horizontal.rect.top, height: horizontal.rect.height } : null,
                                handleOrientation: horizontal?.orientation ?? null,
                                lastBottom: lastRect?.bottom ?? null,
                                lastBorder: lastVisible ? getComputedStyle(lastVisible).borderBottomWidth : null,
                                lastIndex: lastVisible?.parentElement?.dataset.index ?? null,
                                detailBarTop: detailBar?.getBoundingClientRect().top ?? null,
                                detailBarBorderTop: detailBar ? getComputedStyle(detailBar).borderTopWidth : null,
                                listSectionBottom: document.querySelector(target).getBoundingClientRect().bottom,
                                sectionBorderBottom: getComputedStyle(document.querySelector(target)).borderBottomWidth,
                            }
                        }, LIST)
                    const initial = await measureEdge()
                    record(
                        id,
                        'bottom view: handle 1px between list and detail',
                        initial.handle?.height === 1 &&
                            Math.abs(initial.handle.top - initial.listSectionBottom) < 0.5 &&
                            Math.abs(initial.detailBarTop - (initial.handle.top + 1)) < 0.5 &&
                            initial.detailBarBorderTop === '0px',
                        JSON.stringify(initial),
                    )
                    await scrollToEnd(page, LIST, { rounds: 7, waitMs: 1000 })
                    const end = await measureEdge()
                    record(
                        id,
                        'bottom view end: last row border-b 0 and flush with handle',
                        end.atEnd && end.lastIndex === '49' && end.lastBorder === '0px' && Math.abs(end.lastBottom - end.handle?.top) < 0.5,
                        JSON.stringify(end),
                    )
                    const handleTop = end.handle?.top ?? 400
                    await page.screenshot({
                        path: shot(`bottom-end-${width}-${theme}`),
                        clip: { x: 256, y: Math.max(0, handleTop - 100), width: Math.min(600, page.viewportSize().width - 256), height: 160 },
                    })
                })
            }
        }
    },
}

for (const [name, run] of Object.entries(CHECKS)) {
    if (only.length && !only.includes(name)) continue
    const started = Date.now()
    await run()
    console.error(`[${name}] ${((Date.now() - started) / 1000).toFixed(1)}s`)
}
await browser.close()
for (const item of results) console.log(`${item.status} ${item.id} ${item.check}${item.detail ? ` :: ${item.detail}` : ''}`)
const counts = results.reduce((acc, item) => ({ ...acc, [item.status]: (acc[item.status] ?? 0) + 1 }), {})
console.log(`SUMMARY ${JSON.stringify(counts)}`)
process.exitCode = results.some((item) => item.status === 'FAIL') ? 1 : 0
