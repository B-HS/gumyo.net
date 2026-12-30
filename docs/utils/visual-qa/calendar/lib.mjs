import { CALENDAR_MESSAGES } from '../../../../src/shared/calendar/messages/ko'
import { addDaysToDateOnly, getTodayDateOnly } from '../../../../src/shared/lib/date-only'
import { getOutputPath, getOverflow, listProblems, openContext, openScreen, watchConsole } from '../lib.mjs'

export { addDaysToDateOnly as addDays, CALENDAR_MESSAGES as TEXT }

const { ai, common, grid, group, sidebar } = CALENDAR_MESSAGES
const TIME_ZONE = 'Asia/Seoul'

export const SITE = {
    id: 'calendar',
    locale: 'ko-KR',
    defaultTheme: 'dark',
    viewports: {
        380: { width: 380, height: 800 },
        768: { width: 768, height: 1024 },
        1024: { width: 1024, height: 768 },
        1280: { width: 1280, height: 800 },
        1920: { width: 1920, height: 1080 },
    },
}
export const WIDTHS = Object.keys(SITE.viewports).map(Number)
export const SIDEBAR_MIN_WIDTH = 768
export const SIDEBAR_WIDTH = 256
export const AI_INLINE_MIN_WIDTH = 1280
export const AI_PANEL_WIDTH = 400
export const GROUP_COUNT = 13

const SHEET = '[data-slot=bar-sheet]'
const SIDEBAR = '[data-slot=scroll-frame]:has([data-slot=calendar-mini-month]):has(+ main)'
const SHEET_MENU = `${SHEET} [data-slot=scroll-frame] [data-slot=scroll-frame]:has([data-slot=calendar-mini-month])`
const HEADER = 'header[data-sticky-chrome=header]'
const AI_PANEL = `:is(aside[aria-label="${ai.title}"], ${SHEET}:has([data-slot=ai-chat-input]))`

export const SELECTORS = {
    header: HEADER,
    title: `${HEADER} h1`,
    openMenu: `${HEADER} button[aria-label="${sidebar.open}"]`,
    aiToggle: `${HEADER} button[aria-label="${ai.title}"]`,
    today: `${HEADER} button[aria-label="${grid.today}"]`,
    previousMonth: `${HEADER} button[aria-label="${grid.previousMonth}"]`,
    nextMonth: `${HEADER} button[aria-label="${grid.nextMonth}"]`,
    main: 'main',
    grid: '[role=grid]',
    weekdayRow: '[role=row]:has(> [role=columnheader])',
    weekday: '[role=columnheader]',
    week: '[data-week-row]',
    cell: '[role=gridcell]',
    bar: '[data-occurrence-id]',
    more: '[data-week-row] button',
    sidebar: SIDEBAR,
    miniMonth: `${SIDEBAR} [data-slot=calendar-mini-month]`,
    groupSection: `${SIDEBAR} section[aria-label="${group.title}"]`,
    groupRow: '[role=checkbox][data-group-id]',
    exportSection: `${SIDEBAR} section[aria-labelledby]`,
    sheet: SHEET,
    sheetMenu: SHEET_MENU,
    sheetExportSection: `${SHEET_MENU} section[aria-labelledby]`,
    overlay: '[data-slot=sheet-overlay]',
    aiPanel: AI_PANEL,
    aiInput: '[data-slot=ai-chat-input] textarea',
    dialog: '[role=dialog]:not([data-slot=bar-sheet])',
    confirm: '[role=alertdialog]',
    menu: '[role=menu]',
    drawer: '[data-slot=drawer-content]',
    popover: '[data-slot=popover-content]',
}

export const REGIONS = { sidebar: SELECTORS.sidebar, grid: SELECTORS.grid, main: SELECTORS.main, ai: SELECTORS.aiPanel }

/** Today of the calendar, which the browser and the mock hub also take from the Korean clock. */
export const getToday = () => getTodayDateOnly(TIME_ZONE)

/** Returns the first day of the month that is `offset` months away from today. */
export const getMonth = (offset = 0) => {
    const [year, month] = getToday().split('-').map(Number)
    return new Date(Date.UTC(year, month - 1 + offset, 1)).toISOString().slice(0, 10)
}

/** Returns the text that the header and the small calendar show for a month. */
export const getMonthTitle = (offset = 0) => getMonth(offset).slice(0, 7).replace('-', '.')

export const readTitle = (page) => page.locator(`${SELECTORS.title} > span[aria-hidden]`).innerText()

export const getBar = (page, title) => page.locator(`${SELECTORS.bar}[aria-label^="${title},"]`).first()

export const countBars = (page, title) => page.locator(`${SELECTORS.bar}[aria-label^="${title},"]`).count()

export const getCell = (page, date) => page.locator(`${SELECTORS.cell}[data-date="${date}"]`)

export const getGroupRow = (page, id, container = SELECTORS.sidebar) => page.locator(`${container} [data-group-id="${id}"]`)

/** Finds a day of the shown month, other than today, whose lower edge is not covered by an event. */
export const findEmptyDate = (page) =>
    page.evaluate(
        ({ cellSelector, barSelector, today }) => {
            const bars = [...document.querySelectorAll(barSelector)].map((bar) => bar.getBoundingClientRect())
            const isEmpty = (cell) => {
                const { left, right, top, bottom } = cell.getBoundingClientRect()
                return bars.every((bar) => bar.right <= left + 1 || bar.left >= right - 1 || bar.bottom <= top || bar.top >= bottom)
            }
            const weeks = [...document.querySelectorAll('[data-week-row]')].slice(1, 4)
            const cells = weeks.flatMap((week) => [...week.querySelectorAll(cellSelector)].slice(1, 6))
            return cells.find((cell) => cell.dataset.date !== today && isEmpty(cell))?.dataset.date ?? null
        },
        { cellSelector: SELECTORS.cell, barSelector: `${SELECTORS.bar}, ${SELECTORS.more}`, today: getToday() },
    )

/** Presses the lower edge of a day, where no event is drawn. */
export const pressCell = async (page, date, options) => {
    const cell = getCell(page, date)
    await cell.scrollIntoViewIfNeeded()
    const { x, y, width, height } = await cell.boundingBox()
    await page.mouse.click(x + width / 2, y + height - 8, options)
    await page.waitForTimeout(300)
}

/** Presses an event near its start and returns the pressed point. */
export const pressBar = async (page, title, options) => {
    const bar = getBar(page, title)
    await bar.scrollIntoViewIfNeeded()
    const { x, y, width, height } = await bar.boundingBox()
    const point = { x: x + Math.min(26, width / 2), y: y + height / 2 }
    await page.mouse.click(point.x, point.y, options)
    await page.waitForTimeout(400)
    return point
}

export const openAiPanel = async (page) => {
    await page.locator(SELECTORS.aiToggle).click()
    await page.locator(SELECTORS.aiInput).waitFor()
    await page.waitForTimeout(500)
}

/** Opens the menu of a narrow window. A wide one shows it all the time. Returns the selector of the part that holds it. */
export const openMenu = async (page) => {
    if (await page.locator(SELECTORS.sidebar).isVisible()) return SELECTORS.sidebar
    await page.locator(SELECTORS.openMenu).click()
    await page.locator(SELECTORS.sheetMenu).waitFor()
    await page.waitForTimeout(500)
    return SELECTORS.sheetMenu
}

export const press = async (page, container, name, role = 'button') => {
    await page.locator(container).getByRole(role, { name, exact: true }).click()
    await page.waitForTimeout(400)
}

export const pressSave = (page, container) => press(page, container, common.save)

/** Tells where the keyboard focus is. */
export const readFocus = (page) =>
    page.evaluate(() => {
        const { activeElement } = document
        return {
            isGrid: activeElement.getAttribute('role') === 'grid',
            isInGrid: activeElement.closest('[role=grid]') !== null,
            tag: activeElement.tagName.toLowerCase(),
            label: activeElement.getAttribute('aria-label') ?? (activeElement.textContent ?? '').trim().slice(0, 30),
            groupId: activeElement.dataset.groupId ?? null,
        }
    })

/** Lists the error lines of a form, each with the label of its field. */
export const listFieldErrors = (page, container) =>
    page.locator(`${container} [data-slot=field-error]`).evaluateAll((errors) =>
        errors
            .filter((error) => error.textContent.trim() !== '')
            .map((error) => ({
                label: error.parentElement.querySelector('label')?.textContent.trim() ?? null,
                text: error.textContent.trim(),
                isMarked: error.parentElement.querySelector('[aria-invalid=true]') !== null,
            })),
    )

/**
 * Returns `scene`, which opens the calendar or another page, runs the check, and at the end records errors, failed requests and sideways scrolling.
 */
export const createScene =
    ({ browser, record }) =>
    async ({ name, path = '/calendar', ready = path === '/calendar' ? SELECTORS.bar : 'main', ...options }, run) => {
        const { width, theme = SITE.defaultTheme, height } = options
        const id = [name, height ? `${width}x${height}` : width, theme].join('-')
        const context = await openContext(browser, SITE, { ...options, theme })
        const page = await context.newPage()
        const messages = watchConsole(page)
        const shoot = (label, shotOptions) => page.screenshot({ path: getOutputPath(SITE, `${id}${label ? `-${label}` : ''}.png`), ...shotOptions })
        try {
            const { isReady } = await openScreen(page, { path, ready })
            if (!isReady) throw new Error(`화면이 그려지지 않았다: ${page.url()}`)
            await run({ page, context, id, width, theme, shoot, check: (label, isPassed, detail) => record(id, label, isPassed, detail) })
            const overflow = await getOverflow(page)
            record(id, '문서가 가로로 넘치지 않는다', overflow === 0, `${overflow}px`)
        } catch (error) {
            record(id, '장면을 끝까지 돌리지 못함', false, String(error).split('\n').slice(0, 3).join(' '))
            await shoot('error').catch(() => undefined)
        } finally {
            const problems = listProblems(context, messages)
            record(id, '콘솔 오류와 실패한 요청이 없다', problems.length === 0, problems.join(' || '))
            await context.close()
        }
    }

/** Reads `--widths`, `--themes` and the names of the checks. */
export const readMatrix = ({ positional: names, flags }) => {
    const widths = flags.widths?.split(',').map(Number) ?? WIDTHS
    const themes = flags.themes?.split(',') ?? ['dark', 'light']
    const pick = (wantedWidths = WIDTHS, wantedThemes = ['dark', 'light']) =>
        wantedWidths
            .filter((width) => widths.includes(width))
            .flatMap((width) => wantedThemes.filter((theme) => themes.includes(theme)).map((theme) => ({ width, theme })))
    return { names, pick }
}
