import { VALIDATION_MESSAGE } from '../../../../src/entities/hub-calendar/hub-calendar.validate'
import { launchBrowser } from '../../local-hub/browser'
import {
    createRecorder,
    getBox,
    getStyle,
    isInWindow,
    isNear,
    listBoxes,
    listRequests,
    measure,
    parseArguments,
    runChecks,
    waitFor,
} from '../lib.mjs'
import {
    addDays,
    AI_INLINE_MIN_WIDTH,
    AI_PANEL_WIDTH,
    countBars,
    createScene,
    findEmptyDate,
    getBar,
    getCell,
    getMonth,
    getToday,
    GROUP_COUNT,
    listFieldErrors,
    openAiPanel,
    press,
    pressBar,
    pressCell,
    pressSave,
    readFocus,
    readMatrix,
    REGIONS,
    SELECTORS,
    SIDEBAR_MIN_WIDTH,
    TEXT,
} from './lib.mjs'

const { names, pick } = readMatrix(parseArguments(process.argv.slice(2)))
const browser = await launchBrowser()
const recorder = createRecorder()
const scene = createScene({ browser, record: recorder.record })

const WEEK_HEADER_HEIGHT = 28
const LANE_HEIGHT = 28
const BAR_HEIGHT = 24
const COLUMNS = 7
const MIN_CONTRAST = 4.5
const BUSY_DAY_EVENTS = 9
const { common, event: eventText, recurrenceScope } = TEXT
const EVENTS_PATH = '/api/calendar/events/'

const listEventChanges = (context, method) => listRequests(context, { method, path: EVENTS_PATH })

const waitForChange = async (context, method, count = 1) => {
    await waitFor(async () => (await listEventChanges(context, method)).length >= count)
    return listEventChanges(context, method)
}

const readBarStart = async (page, title) => (await getBar(page, title).getAttribute('aria-label')).match(/, (\d{4}-\d{2}-\d{2})/)[1]

/** Measures text against what is painted behind it, with every see-through layer mixed in. */
const readContrast = (page, selector) =>
    page.locator(selector).evaluateAll((elements) => {
        const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
        const paint = (layers) => {
            canvas.globalAlpha = 1
            canvas.fillStyle = '#fff'
            canvas.fillRect(0, 0, 1, 1)
            layers.forEach(({ color, opacity = 1 }) => {
                canvas.globalAlpha = opacity
                canvas.fillStyle = color
                canvas.fillRect(0, 0, 1, 1)
            })
            return [...canvas.getImageData(0, 0, 1, 1).data].slice(0, 3)
        }
        const getLuminance = (rgb) => {
            const [r, g, b] = rgb.map((value) => value / 255).map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4))
            return 0.2126 * r + 0.7152 * g + 0.0722 * b
        }
        return elements.map((element) => {
            const style = getComputedStyle(element)
            const tint = element.querySelector(':scope > [aria-hidden=true]')
            const tintStyle = tint && getComputedStyle(tint)
            const background = [
                { color: style.backgroundColor },
                ...(tintStyle ? [{ color: tintStyle.backgroundColor, opacity: Number(tintStyle.opacity) }] : []),
            ]
            const [behind, text, plain] = [
                paint(background),
                paint([...background, { color: style.color }]),
                paint([{ color: style.backgroundColor }]),
            ]
            const [light, dark] = [getLuminance(behind), getLuminance(text)].toSorted((a, b) => b - a)
            return {
                label: element.getAttribute('aria-label') ?? element.textContent.trim(),
                contrast: (light + 0.05) / (dark + 0.05),
                tint: Math.hypot(...behind.map((value, index) => value - plain[index])),
            }
        })
    })

const checkLayout = async ({ page, width, check }) => {
    const [grid, main, weekdayRow] = [
        await getBox(page, SELECTORS.grid),
        await getBox(page, SELECTORS.main),
        await getBox(page, SELECTORS.weekdayRow),
    ]
    const [weeks, cells, weekdays] = [
        await listBoxes(page, SELECTORS.week),
        await listBoxes(page, SELECTORS.cell),
        await listBoxes(page, SELECTORS.weekday),
    ]
    const isSame = (a, b) => ['x', 'y', 'width', 'height'].every((side) => isNear(a[side], b[side]))
    check('격자가 본문을 채운다', isSame(grid, main), { grid, main })
    check(
        '본문이 창의 오른쪽 아래까지 닿는다',
        isInWindow(page, main) && isNear(main.right, width) && isNear(main.bottom, page.viewportSize().height),
        main,
    )

    const isNarrow = width < SIDEBAR_MIN_WIDTH
    check(
        '요일 줄이 머리말 바로 아래의 제 높이에 있다',
        isNear(weekdayRow.height, isNarrow ? 32 : 40) && isNear(weekdayRow.bottom, isNarrow ? 72 : 84),
        weekdayRow,
    )
    check('6주 42칸 7요일이 나온다', weeks.length === 6 && cells.length === 42 && weekdays.length === COLUMNS, [
        weeks.length,
        cells.length,
        weekdays.length,
    ])

    const columnWidth = weeks[0].width / COLUMNS
    const isOnColumn = ({ x }) => isNear((x - weeks[0].x) / columnWidth, Math.round((x - weeks[0].x) / columnWidth), 0.02)
    check(
        '칸이 같은 폭의 7열에 놓인다',
        cells.every((cell) => isOnColumn(cell) && isNear(cell.width, columnWidth, 1)),
        `열 ${columnWidth.toFixed(1)}px`,
    )
    check(
        '주가 빈틈 없이 이어진다',
        weeks.every((week, index) => index === 0 || isNear(week.y, weeks[index - 1].bottom)),
    )

    const bars = await listBoxes(page, SELECTORS.bar)
    const isOnLane = (bar) => {
        const week = weeks.findLast(({ y }) => y <= bar.y)
        const lane = (bar.y - week.y - WEEK_HEADER_HEIGHT) / LANE_HEIGHT
        return isNear(lane, Math.round(lane), 0.05) && lane > -0.05 && isNear(bar.height, BAR_HEIGHT)
    }
    const misplaced = bars.filter((bar) => !isOnColumn({ x: bar.x - 1 }) || !isOnLane(bar))
    check(
        '막대가 날짜 숫자 아래의 열과 줄에 맞는다',
        bars.length > 0 && misplaced.length === 0,
        `막대 ${bars.length}개, 어긋남 ${misplaced.map(({ label }) => label).join(' | ')}`,
    )
}

const checkBars = async ({ page, width, check }) => {
    const bars = await page.locator(SELECTORS.bar).evaluateAll((elements) =>
        elements.map((bar) => {
            const weekDates = [...bar.closest('[data-week-row]').querySelectorAll('[data-date]')]
            const { left } = bar.getBoundingClientRect()
            const firstDate = weekDates.findLast((cell) => cell.getBoundingClientRect().left <= left + 1).dataset.date
            const text = bar.querySelector(':scope > span:not([aria-hidden])')
            const time = text.querySelector('span')
            const [, title, startDate] = bar.getAttribute('aria-label').match(/^(.*), (\d{4}-\d{2}-\d{2})(?: - .*)?$/)
            return {
                title,
                isStart: firstDate === startDate,
                hasTitle: text.textContent.endsWith(title),
                isShortened: getComputedStyle(text).textOverflow === 'ellipsis' && getComputedStyle(text).whiteSpace === 'nowrap',
                layers: bar.querySelectorAll(':scope > [aria-hidden=true]').length,
                timeDisplay: time && getComputedStyle(time).display,
            }
        }),
    )
    const [starts, rests] = [bars.filter(({ isStart }) => isStart), bars.filter(({ isStart }) => !isStart)]
    check(
        '이어지는 막대에도 제목이 있고 넘치면 줄인다',
        rests.length > 0 && bars.every((bar) => bar.hasTitle && bar.isShortened),
        `시작 ${starts.length}, 이어짐 ${rests.length}`,
    )
    check(
        '색 띠와 시각은 시작하는 막대에만 있다',
        starts.every(({ layers }) => layers === 2) && rests.every(({ layers, timeDisplay }) => layers === 1 && timeDisplay === null),
    )
    const times = starts.map(({ timeDisplay }) => timeDisplay).filter(Boolean)
    check('시각은 900px 부터 보인다', times.length > 0 && times.every((display) => display === (width >= 900 ? 'inline' : 'none')), [
        ...new Set(times),
    ])
}

const checkMeasures = async (page, check) => {
    const { panelOverflow, radius, weight, shadow, doubleBorders, brightInDark, darkInLight } = await measure(page, { regions: REGIONS })
    Object.entries({ panelOverflow, radius, weight, shadow, doubleBorders, brightInDark, darkInLight }).forEach(([name, found]) =>
        check(`모양 규칙: ${name}`, found.length === 0, found.slice(0, 3).join(' | ')),
    )
}

const setDate = async (page, container, label, date) => {
    await page
        .locator(container)
        .getByRole('button', { name: new RegExp(`^${label}, `) })
        .click()
    const input = page.getByRole('textbox', { name: '날짜 직접 입력' })
    await input.fill(date.replaceAll('-', '.'))
    await input.press('Enter')
    if (await input.isVisible()) await page.keyboard.press('Escape')
    await page.waitForTimeout(250)
}

const setTime = async (page, container, label, time) => {
    const [hour, minute] = time.split(':')
    await page
        .locator(container)
        .getByRole('combobox', { name: `${label} 시` })
        .selectOption(hour)
    await page
        .locator(container)
        .getByRole('combobox', { name: `${label} 분` })
        .selectOption(minute)
}

const hasOnlyErrors = (errors, expected) =>
    errors.length === expected.length &&
    expected.every(([label, text]) => errors.some((error) => error.label === label && error.text === text && error.isMarked))

const TITLE_ERROR = [eventText.fields.title, VALIDATION_MESSAGE.titleRequired]
const END_DATE_ERROR = [eventText.fields.endDate, VALIDATION_MESSAGE.endDateBeforeStartDate]
const END_TIME_ERROR = [eventText.fields.endDate, VALIDATION_MESSAGE.endTimeBeforeStartTime]
const EDIT_POPOVER = `${SELECTORS.popover}[aria-label="${eventText.edit}"]`

const openEventMenu = async (page, title) => {
    const point = await pressBar(page, title, { button: 'right' })
    await page.locator(SELECTORS.menu).waitFor()
    return point
}

const isAtPoint = ({ y, bottom }, point) => isNear(y, point.y + 8, 2) || isNear(bottom, point.y - 8, 2)

const drag = async (page, from, to) => {
    await page.mouse.move(from.x, from.y)
    await page.mouse.down()
    await page.mouse.move(from.x + 8, from.y, { steps: 3 })
    await page.mouse.move(to.x, to.y, { steps: 12 })
    await page.waitForTimeout(300)
}

const getDropPoint = async (page, date) => {
    const { x, y, width, height } = await getCell(page, date).boundingBox()
    return { x: x + width / 2, y: y + height - 12 }
}

const CHECKS = {
    layout: async () => {
        for (const size of [...pick(), ...pick([1280]).map((item) => ({ ...item, height: 600 }))]) {
            await scene({ name: 'layout', ...size }, async (opened) => {
                await checkLayout(opened)
                await checkBars(opened)
                await checkMeasures(opened.page, opened.check)
                const scroll = await opened.page.locator(SELECTORS.grid).evaluate((grid, weekdayRow) => {
                    grid.scrollTop = grid.scrollHeight
                    const [weekday, last] = [grid.querySelector(weekdayRow), [...grid.querySelectorAll('[data-week-row]')].at(-1)].map((item) =>
                        item.getBoundingClientRect(),
                    )
                    const { top, bottom } = grid.getBoundingClientRect()
                    grid.scrollTop = 0
                    return { headerGap: weekday.top - top, endGap: bottom - last.bottom }
                }, SELECTORS.weekdayRow)
                opened.check(
                    '끝까지 내려도 요일 줄이 남고 마지막 주가 아래에 닿는다',
                    isNear(scroll.headerGap, 0) && isNear(scroll.endGap, 0, 1),
                    scroll,
                )
                await opened.shoot()
            })
        }
    },

    colors: async () => {
        for (const size of pick([380, 1280])) {
            await scene({ name: 'colors', ...size }, async ({ page, check, shoot }) => {
                const bars = await readContrast(page, SELECTORS.bar)
                const worst = bars.toSorted((a, b) => a.contrast - b.contrast)[0]
                check('막대의 글자가 읽힌다', worst.contrast >= MIN_CONTRAST, `${worst.contrast.toFixed(2)} ${worst.label}`)
                const palest = bars.toSorted((a, b) => a.tint - b.tint)[0]
                check('팔레트에 없는 색까지 모든 막대에 색이 보인다', palest.tint > 5, `${palest.tint.toFixed(1)} ${palest.label}`)
                const chip = await getStyle(page, '[aria-current=date] span', ['borderTopLeftRadius', 'fontWeight', 'backgroundColor'])
                check('오늘에 칸 표시가 있다', chip.borderTopLeftRadius === '2px' && chip.fontWeight === '600', chip)
                const selected = await page
                    .locator('[role=gridcell][aria-selected=true]')
                    .evaluateAll((cells) => cells.map(({ dataset }) => dataset.date))
                check('처음에는 오늘이 골라져 있다', selected.join() === getToday(), selected)
                await shoot()
            })
        }
    },

    focus: async () => {
        for (const size of pick([380, 1280])) {
            await scene({ name: 'focus', ...size }, async ({ page, check, shoot }) => {
                await pressBar(page, '3일 워크숍')
                const selected = await getBar(page, '3일 워크숍').evaluate((bar) => {
                    const { outlineStyle, outlineWidth, outlineOffset } = getComputedStyle(bar)
                    return [outlineStyle, outlineWidth, outlineOffset].join(' ')
                })
                check('고른 막대에 안쪽 1px 선이 있다', selected === 'solid 1px -1px', selected)

                await page.locator(SELECTORS.grid).focus()
                await page.keyboard.press('Shift+Tab')
                await page.keyboard.press('Tab')
                const line = await page.locator(SELECTORS.main).evaluate((main) => {
                    const { display, borderTopWidth, borderBottomWidth } = getComputedStyle(main, '::after')
                    return { display, borderTopWidth, borderBottomWidth }
                })
                check(
                    '키보드로 격자에 오면 본문 둘레에 선이 있다',
                    (await readFocus(page)).isGrid && line.display === 'block' && line.borderTopWidth === '1px',
                    line,
                )
                await shoot('grid')

                await page.keyboard.press('Tab')
                const isBar = await page.evaluate(() => document.activeElement.matches('[data-occurrence-id]:focus-visible'))
                check('다음 Tab 은 막대로 간다', isBar, await readFocus(page))

                await pressCell(page, await findEmptyDate(page))
                const { display } = await page.locator(SELECTORS.main).evaluate((main) => ({ display: getComputedStyle(main, '::after').display }))
                check('마우스로 칸을 누르면 초점만 오고 선은 없다', (await readFocus(page)).isGrid && display === 'none', {
                    display,
                    ...(await readFocus(page)),
                })
            })
        }
    },

    day: async () => {
        for (const size of [...pick([380, 768, 1280]), ...pick([1280], ['dark']).map((item) => ({ ...item, height: 360 }))]) {
            await scene({ name: 'day', ...size }, async ({ page, width, check, shoot }) => {
                const more = await listBoxes(page, SELECTORS.more)
                check(
                    '더보기 버튼이 넷째 줄에 있다',
                    more.length > 0 && more.every(({ height }) => isNear(height, BAR_HEIGHT)),
                    more.map(({ label }) => label),
                )
                await page.locator(SELECTORS.more).last().click()
                await page.locator(SELECTORS.drawer).waitFor()
                await page.waitForTimeout(600)
                const drawer = await getBox(page, SELECTORS.drawer)
                const height = page.viewportSize().height
                check('서랍이 창 아래에 붙고 85% 를 넘지 않는다', isNear(drawer.bottom, height, 1) && drawer.height <= height * 0.85 + 1, drawer)
                check('서랍의 폭이 맞는다', isNear(drawer.width, width < 640 ? width : 576, 1), `${drawer.width}`)

                const rows = await page
                    .locator(`${SELECTORS.drawer} li`)
                    .evaluateAll((items) =>
                        items.map((item) => ({ title: item.querySelector('button').textContent, overflow: item.scrollWidth - item.clientWidth })),
                    )
                check(
                    '그날의 일정이 모두 나오고 긴 제목은 줄을 바꾼다',
                    rows.length >= BUSY_DAY_EVENTS && rows.every(({ overflow }) => overflow <= 1),
                    rows.map(({ title }) => title.slice(0, 12)),
                )
                const lastRow = page.locator(`${SELECTORS.drawer} li`).last()
                await lastRow.scrollIntoViewIfNeeded()
                await page.waitForTimeout(200)
                check('마지막 줄까지 내려갈 수 있다', (await lastRow.boundingBox()).y < height)
                await shoot()

                await page.keyboard.press('Escape')
                await page.waitForTimeout(600)
                check(
                    'Esc 로 닫으면 초점이 격자 안으로 돌아온다',
                    (await page.locator(SELECTORS.drawer).count()) === 0 && (await readFocus(page)).isInGrid,
                    await readFocus(page),
                )

                await page.locator(SELECTORS.more).last().click()
                await page.locator(`${SELECTORS.drawer} li button`).first().click()
                await page.locator(SELECTORS.popover).waitFor()
                await page.waitForTimeout(400)
                check(
                    '서랍의 일정을 누르면 상세가 창 안에 열린다',
                    isInWindow(page, await getBox(page, SELECTORS.popover)),
                    await getBox(page, SELECTORS.popover),
                )
            })
        }
    },

    drag: async () => {
        for (const size of pick([768, 1280])) {
            await scene({ name: 'drag', ...size }, async ({ page, context, check, shoot }) => {
                const title = '치과 예약'
                const start = await readBarStart(page, title)
                const target = addDays(start, 1)
                const box = await getBar(page, title).boundingBox()
                await drag(page, { x: box.x + box.width / 2, y: box.y + box.height / 2 }, await getDropPoint(page, target))
                const overlay = await getBox(page, '[data-slot=event-drag-overlay]')
                const [hoveredOutline, sourceOpacity] = [
                    await getCell(page, target).evaluate((cell) => getComputedStyle(cell).outlineStyle),
                    await getBar(page, title).evaluate((bar) => getComputedStyle(bar.parentElement).opacity),
                ]
                check(
                    '끄는 동안 따라오는 막대, 놓을 칸, 흐려진 막대가 보인다',
                    isNear(overlay?.height, BAR_HEIGHT) && hoveredOutline === 'solid' && Number(sourceOpacity) < 0.5,
                    { overlay, hoveredOutline, sourceOpacity },
                )
                await shoot('move')
                await page.mouse.up()
                const moved = await waitForChange(context, 'PATCH')
                check(
                    '옮기면 날짜를 한 번 보낸다',
                    moved.length === 1 && moved[0].body.startDate === target && moved[0].body.endDate === target,
                    moved.map(({ body }) => body),
                )
                await page.waitForTimeout(500)
                check('막대가 새 날짜에 있다', (await readBarStart(page, title)) === target, await readBarStart(page, title))

                const resized = '독서 모임'
                const resizeStart = await readBarStart(page, resized)
                const lastDate = addDays(resizeStart, 2)
                await getBar(page, resized).hover()
                const handle = page
                    .locator('[data-slot=event-bar]', { has: getBar(page, resized) })
                    .locator('[data-slot=event-resize-handle][data-edge=end]')
                await page.waitForTimeout(250)
                const opacity = await handle.evaluate((element) => Number(getComputedStyle(element).opacity))
                check('막대에 올리면 손잡이가 보인다', opacity > 0, `${opacity}`)
                const handleBox = await handle.boundingBox()
                const isInSameWeek = new Date(resizeStart).getUTCDay() <= 4
                await drag(page, { x: handleBox.x + handleBox.width / 2, y: handleBox.y + handleBox.height / 2 }, await getDropPoint(page, lastDate))
                const [preview, week] = [await getBox(page, '[data-slot=resize-preview]'), await getBox(page, SELECTORS.week)]
                check(
                    '늘릴 길이를 미리 보인다',
                    preview !== null && (!isInSameWeek || isNear(preview.width + 2, (week.width / COLUMNS) * 3, 1.5)),
                    preview,
                )
                await shoot('resize')
                await page.mouse.up()
                const changes = await waitForChange(context, 'PATCH', 2)
                check(
                    '종일 일정의 끝은 다음 날로 보낸다',
                    changes.at(-1).body.startDate === resizeStart && changes.at(-1).body.endDate === addDays(lastDate, 1),
                    changes.at(-1).body,
                )
            })
        }
    },

    keyboard: async () => {
        for (const size of pick([380, 1280], ['dark'])) {
            await scene({ name: 'keyboard', ...size }, async ({ page, context, check }) => {
                const readSelected = () => page.locator('[role=gridcell][aria-selected=true]').getAttribute('data-date')
                const date = addDays(getMonth(), 9)
                await pressCell(page, date)
                const trail = []
                for (const [key, days] of [
                    ['ArrowRight', 1],
                    ['ArrowDown', 8],
                    ['ArrowLeft', 7],
                    ['ArrowUp', 0],
                ]) {
                    await page.keyboard.press(key)
                    await page.waitForTimeout(100)
                    trail.push([await readSelected(), addDays(date, days)])
                }
                check(
                    '방향키로 고른 날이 움직인다',
                    trail.every(([actual, expected]) => actual === expected),
                    trail,
                )

                await page.keyboard.press('Enter')
                await page.locator(SELECTORS.dialog).waitFor()
                const startLabel = await page
                    .locator(SELECTORS.dialog)
                    .getByRole('button', { name: /^시작, / })
                    .getAttribute('aria-label')
                check('Enter 는 고른 날의 새 일정을 연다', startLabel.endsWith(date.replaceAll('-', '.')), startLabel)
                await page.locator(SELECTORS.dialog).getByRole('textbox', { name: eventText.fields.title }).fill('가')
                for (const key of ['ArrowDown', 'Delete', 'F2']) await page.keyboard.press(key)
                check(
                    '창에서 누른 키는 격자를 움직이지 않는다',
                    (await readSelected()) === date && (await page.locator(SELECTORS.confirm).count()) === 0,
                )
                await page.keyboard.press('Escape')
                await page.waitForTimeout(400)
                check(
                    'Esc 로 닫으면 초점이 격자에 온다',
                    (await page.locator(SELECTORS.dialog).count()) === 0 && (await readFocus(page)).isGrid,
                    await readFocus(page),
                )

                const title = '독서 모임'
                await pressBar(page, title)
                await page.keyboard.press('Delete')
                await page.locator(SELECTORS.confirm).waitFor()
                await page.waitForTimeout(300)
                await press(page, SELECTORS.confirm, common.cancel)
                check(
                    '삭제를 취소하면 아무것도 보내지 않는다',
                    (await listEventChanges(context, 'DELETE')).length === 0 && (await countBars(page, title)) === 1,
                )
                await page.keyboard.press('Delete')
                await press(page, SELECTORS.confirm, common.delete)
                const deleted = await waitForChange(context, 'DELETE')
                await page.waitForTimeout(400)
                check(
                    '삭제하면 막대가 없어지고 초점은 격자에 남는다',
                    deleted.length === 1 && (await countBars(page, title)) === 0 && (await readFocus(page)).isInGrid,
                    await readFocus(page),
                )

                await getBar(page, '치과 예약').focus()
                await page.keyboard.press('Enter')
                await page.locator(SELECTORS.popover).waitFor()
                await page.waitForTimeout(300)
                check(
                    '막대에서 Enter 는 상세를 열고 초점을 준다',
                    await page.locator(SELECTORS.popover).evaluate((popover) => popover.contains(document.activeElement)),
                )
                await page.keyboard.press('Escape')
                await page.waitForTimeout(400)
                await getBar(page, '치과 예약').focus()
                await page.keyboard.press('F2')
                await page.locator(EDIT_POPOVER).waitFor()
                check('막대에서 F2 는 수정 창을 연다', true)
            })
        }
    },

    create: async () => {
        for (const size of [...pick([380, 1280]), ...pick([1280], ['light']).map((item) => ({ ...item, height: 560 }))]) {
            await scene({ name: 'create', ...size }, async ({ page, context, check, shoot }) => {
                const date = await findEmptyDate(page)
                await pressCell(page, date, { clickCount: 2 })
                const form = page.locator(SELECTORS.dialog)
                await form.waitFor()
                await page.waitForTimeout(300)
                check(
                    '칸을 두 번 누르면 새 일정이 창 안에 열린다',
                    isInWindow(page, await getBox(page, SELECTORS.dialog)),
                    await getBox(page, SELECTORS.dialog),
                )
                check('색이 9개다', (await form.getByRole('radio').count()) === 9)

                await pressSave(page, SELECTORS.dialog)
                const emptyErrors = await listFieldErrors(page, SELECTORS.dialog)
                check('제목이 비면 그 칸에 한국어로 알린다', hasOnlyErrors(emptyErrors, [TITLE_ERROR]), emptyErrors)

                await setDate(page, SELECTORS.dialog, eventText.fields.endDate, addDays(date, -1))
                await pressSave(page, SELECTORS.dialog)
                const dateErrors = await listFieldErrors(page, SELECTORS.dialog)
                check('끝이 시작보다 빠르면 종료 칸에도 알린다', hasOnlyErrors(dateErrors, [TITLE_ERROR, END_DATE_ERROR]), dateErrors)
                check('오류가 여럿이어도 창 안에 있다', isInWindow(page, await getBox(page, SELECTORS.dialog)))
                await shoot('errors')

                await setDate(page, SELECTORS.dialog, eventText.fields.endDate, date)
                await form.getByRole('textbox', { name: eventText.fields.title }).fill('새로 만든 일정')
                await form.getByRole('checkbox', { name: eventText.fields.allDay }).click()
                await setTime(page, SELECTORS.dialog, eventText.fields.startTime, '15:00')
                await setTime(page, SELECTORS.dialog, eventText.fields.endTime, '10:00')
                await pressSave(page, SELECTORS.dialog)
                const timeErrors = await listFieldErrors(page, SELECTORS.dialog)
                check('끝 시각이 빠르면 종료 칸에만 알린다', hasOnlyErrors(timeErrors, [END_TIME_ERROR]), timeErrors)
                check('잘못된 값은 보내지 않는다', (await listEventChanges(context, 'POST')).length === 0)

                await setTime(page, SELECTORS.dialog, eventText.fields.endTime, '16:30')
                await form.getByRole('combobox', { name: eventText.fields.group, exact: true }).click()
                await page.getByRole('option', { name: '공부' }).click()
                await form.getByRole('radio', { name: '초록' }).click()
                await shoot('filled')
                await pressSave(page, SELECTORS.dialog)
                const [created] = await waitForChange(context, 'POST')
                const expected = {
                    title: '새로 만든 일정',
                    startDate: date,
                    endDate: date,
                    startTime: '15:00',
                    endTime: '16:30',
                    isAllDay: false,
                    groupId: 'grp-study',
                    color: 'bg-green-500',
                }
                check(
                    '적은 값을 그대로 보낸다',
                    Object.entries(expected).every(([name, value]) => created?.body[name] === value),
                    created?.body,
                )
                await page.waitForTimeout(500)
                check(
                    '저장하면 창이 닫히고 막대가 생긴다',
                    (await form.count()) === 0 && (await countBars(page, expected.title)) === 1 && (await readFocus(page)).isInGrid,
                    await readFocus(page),
                )
            })
        }
    },

    detail: async () => {
        for (const size of pick([380, 1280])) {
            await scene({ name: 'detail', ...size }, async ({ page, check, shoot }) => {
                const title = '설명이 긴 일정'
                const point = await pressBar(page, title, { clickCount: 2 })
                await page.locator(SELECTORS.popover).waitFor()
                await page.waitForTimeout(300)
                const box = await getBox(page, SELECTORS.popover)
                check('상세가 누른 자리에서 창 안으로 열린다', box.label === title && isInWindow(page, box) && isAtPoint(box, point), { box, point })
                check('마우스로 열면 초점은 격자에 남는다', (await readFocus(page)).isInGrid, await readFocus(page))
                await shoot()
                await page.keyboard.press('Delete')
                await page.locator(SELECTORS.confirm).waitFor()
                await page.waitForTimeout(300)
                check('상세를 띄운 채 Delete 는 상세를 닫고 확인을 연다', (await page.locator(SELECTORS.popover).count()) === 0)
                check('확인 창이 창 안에 있다', isInWindow(page, await getBox(page, SELECTORS.confirm)))
                await press(page, SELECTORS.confirm, common.cancel)

                await pressBar(page, '치과 예약', { clickCount: 2 })
                await press(page, SELECTORS.popover, common.edit)
                await page.locator(EDIT_POPOVER).waitFor()
                check('상세의 수정은 수정 창으로 이어진다', isInWindow(page, await getBox(page, EDIT_POPOVER)), await getBox(page, EDIT_POPOVER))
            })
        }
    },

    menu: async () => {
        for (const size of pick([380, 1280])) {
            await scene({ name: 'menu', ...size }, async ({ page, context, check, shoot }) => {
                await openEventMenu(page, '러닝 모임')
                const groups = page.locator(`${SELECTORS.menu} [role=menuitemradio]`)
                const checked = await groups.evaluateAll((items) =>
                    items.filter((item) => item.getAttribute('aria-checked') === 'true').map((item) => item.textContent.trim()),
                )
                check('그룹이 모두 나오고 지금 그룹에 표시가 있다', (await groups.count()) === GROUP_COUNT + 1 && checked.join() === '운동', checked)
                check('메뉴가 창 안에 있다', isInWindow(page, await getBox(page, SELECTORS.menu)), await getBox(page, SELECTORS.menu))
                await shoot()
                await page.keyboard.press('Escape')
                await page.waitForTimeout(400)
                check(
                    'Esc 로 닫으면 초점이 격자에 온다',
                    (await page.locator(SELECTORS.menu).count()) === 0 && (await readFocus(page)).isInGrid,
                    await readFocus(page),
                )

                const point = await openEventMenu(page, '치과 예약')
                await press(page, SELECTORS.menu, eventText.edit, 'menuitem')
                await page.locator(EDIT_POPOVER).waitFor()
                await page.waitForTimeout(500)
                const editBox = await getBox(page, EDIT_POPOVER)
                check(
                    '메뉴의 수정이 누른 자리에서 창 안으로 열린다',
                    isInWindow(page, editBox) && (isAtPoint(editBox, point) || page.viewportSize().height - editBox.height < 200),
                    { editBox, point },
                )
                await shoot('edit')

                const title = page.locator(EDIT_POPOVER).getByRole('textbox', { name: eventText.fields.title })
                await title.fill('')
                await setDate(page, EDIT_POPOVER, eventText.fields.endDate, addDays(await readBarStart(page, '치과 예약'), -1))
                await pressSave(page, EDIT_POPOVER)
                const errors = await listFieldErrors(page, EDIT_POPOVER)
                check(
                    '수정 창도 칸마다 한국어로 알리고 보내지 않는다',
                    hasOnlyErrors(errors, [TITLE_ERROR, END_DATE_ERROR]) && (await listEventChanges(context, 'PATCH')).length === 0,
                    errors,
                )
                await shoot('edit-errors')
                await setDate(page, EDIT_POPOVER, eventText.fields.endDate, await readBarStart(page, '치과 예약'))
                await title.fill('치과 예약 수정')
                await pressSave(page, EDIT_POPOVER)
                const [patched] = await waitForChange(context, 'PATCH')
                check('바뀐 제목만 보낸다', JSON.stringify(patched?.body) === JSON.stringify({ title: '치과 예약 수정' }), patched?.body)
                await page.waitForTimeout(400)
                check(
                    '저장하면 닫히고 초점이 격자에 온다',
                    (await page.locator(EDIT_POPOVER).count()) === 0 && (await readFocus(page)).isInGrid,
                    await readFocus(page),
                )

                await openEventMenu(page, '취소된 일정')
                await press(page, SELECTORS.menu, '공부', 'menuitemradio')
                const changes = await waitForChange(context, 'PATCH', 2)
                check(
                    '그룹을 고르면 그룹만 보낸다',
                    JSON.stringify(changes.at(-1).body) === JSON.stringify({ groupId: 'grp-study' }),
                    changes.at(-1).body,
                )

                await openEventMenu(page, '미정 일정')
                await press(page, SELECTORS.menu, eventText.delete, 'menuitem')
                await press(page, SELECTORS.confirm, common.delete)
                await waitForChange(context, 'DELETE')
                await page.waitForTimeout(400)
                check(
                    '메뉴의 삭제가 막대를 지운다',
                    (await countBars(page, '미정 일정')) === 0 && (await readFocus(page)).isInGrid,
                    await readFocus(page),
                )
            })
        }
    },

    recurrence: async () => {
        for (const size of pick([380, 1280], ['dark'])) {
            await scene({ name: 'recurrence', ...size }, async ({ page, context, check, shoot }) => {
                const title = '매주 회의'
                const total = await countBars(page, title)
                const choose = async (scope) => {
                    await page.locator(SELECTORS.confirm).getByRole('radio', { name: recurrenceScope.options[scope], exact: true }).click()
                    await press(page, SELECTORS.confirm, recurrenceScope.apply)
                    await page.waitForTimeout(400)
                }
                const firstDate = await readBarStart(page, title)
                await pressBar(page, title)
                await page.keyboard.press('Delete')
                await page.locator(SELECTORS.confirm).waitFor()
                check(
                    '반복 일정은 범위를 묻는다',
                    (await page.locator(SELECTORS.confirm).getByRole('radio').count()) === 3 &&
                        isInWindow(page, await getBox(page, SELECTORS.confirm)),
                )
                await shoot()
                await press(page, SELECTORS.confirm, common.cancel)
                check('범위를 고르지 않으면 보내지 않는다', (await listEventChanges(context, 'DELETE')).length === 0)
                await page.keyboard.press('Delete')
                await choose('one')
                const [deleted] = await waitForChange(context, 'DELETE')
                check(
                    '이 일정만 지운다',
                    deleted?.search === `?scope=one&occurrenceDate=${firstDate}` && (await countBars(page, title)) === total - 1,
                    deleted?.search,
                )

                const secondDate = await readBarStart(page, title)
                await getBar(page, title).focus()
                await page.keyboard.press('F2')
                const input = page.locator(EDIT_POPOVER).getByRole('textbox', { name: eventText.fields.title })
                await input.fill('바뀐 회의')
                await pressSave(page, EDIT_POPOVER)
                await choose('following')
                const [patched] = await waitForChange(context, 'PATCH')
                const expected = { title: '바뀐 회의', scope: 'following', occurrenceDate: secondDate }
                check(
                    '이 일정과 이후를 고친다',
                    Object.entries(expected).every(([name, value]) => patched?.body[name] === value) &&
                        (await countBars(page, '바뀐 회의')) === total - 1,
                    patched?.body,
                )

                await pressBar(page, '바뀐 회의')
                await page.keyboard.press('Delete')
                await choose('all')
                await waitForChange(context, 'DELETE', 2)
                check('모든 일정을 지운다', (await countBars(page, '바뀐 회의')) === 0)
            })
        }
    },

    aiBeside: async () => {
        for (const size of pick([1024, 1280], ['dark'])) {
            await scene({ name: 'ai-beside', ...size }, async ({ page, width, check }) => {
                const before = await getBox(page, SELECTORS.grid)
                await openAiPanel(page)
                const after = await getBox(page, SELECTORS.grid)
                const expected = width >= AI_INLINE_MIN_WIDTH ? AI_PANEL_WIDTH : 0
                check('AI 패널은 넓은 창에서만 격자를 줄인다', isNear(before.width - after.width, expected, 1.5), `${before.width} -> ${after.width}`)
            })
        }
    },
}

await runChecks(CHECKS, { names, recorder })
await browser.close()
