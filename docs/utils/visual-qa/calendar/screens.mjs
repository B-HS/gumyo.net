import { openAiPanel, openMenu, pressBar, SELECTORS, SIDEBAR_MIN_WIDTH, TEXT } from './lib.mjs'

const DEV_THEME_SCRIPT_WARNING = /Encountered a script tag while rendering/
export const LOAD_FAILURE = /ApiError: mock failure/
const CALENDAR = { path: '/calendar', ready: SELECTORS.bar }

export const askAi = async (page) => {
    await openAiPanel(page)
    await page.locator(SELECTORS.aiInput).fill('이번 달 일정을 표로 요약해 줘')
    await page.keyboard.press('Enter')
    await page.getByText('컨텍스트에 없는 일정은').waitFor()
    await page.waitForTimeout(400)
}

/** Screens that the shared scripts open by name. `isSmoke` marks the ones that `smoke.mjs` opens without `--screens`. */
export const SCREENS = [
    { name: 'home', path: '/', isSignedIn: false, isSmoke: true },
    { name: 'home-signed-in', path: '/' },
    { name: 'about', path: '/about', isSignedIn: false, isSmoke: true },
    { name: 'login', path: '/login', isSignedIn: false, ready: 'main button', isSmoke: true },
    { name: 'not-found', path: '/no-such-page', isSignedIn: false, allowStatus: [404], expectedErrors: [DEV_THEME_SCRIPT_WARNING] },
    { name: 'calendar', ...CALENDAR, isSmoke: true },
    { name: 'calendar-signed-out', path: '/calendar', isSignedIn: false, ready: 'main button' },
    { name: 'calendar-ai', ...CALENDAR, prepare: openAiPanel, isSmoke: true },
    { name: 'calendar-ai-chat', ...CALENDAR, prepare: askAi },
    { name: 'calendar-no-ai', ...CALENDAR, cookies: { mock_empty: 'ai-providers' } },
    { name: 'calendar-empty', path: '/calendar', ready: SELECTORS.grid, cookies: { mock_empty: 'events,groups' } },
    {
        name: 'calendar-error',
        path: '/calendar',
        ready: '[role=alert] h1',
        cookies: { mock_fail: 'events' },
        allowStatus: [500],
        expectedErrors: [LOAD_FAILURE],
    },
    { name: 'calendar-menu', ...CALENDAR, isShown: (width) => width < SIDEBAR_MIN_WIDTH, prepare: openMenu },
    {
        name: 'calendar-day',
        ...CALENDAR,
        prepare: async (page) => {
            await page.locator(SELECTORS.more).first().click()
            await page.locator(SELECTORS.drawer).waitFor()
        },
    },
    {
        name: 'calendar-detail',
        ...CALENDAR,
        prepare: async (page) => {
            await pressBar(page, '치과 예약', { clickCount: 2 })
            await page.locator(SELECTORS.popover).waitFor()
        },
    },
    {
        name: 'calendar-search',
        ...CALENDAR,
        prepare: async (page) => {
            const menu = await openMenu(page)
            await page.locator(menu).getByRole('button', { name: TEXT.search.title }).click()
            await page.getByRole('searchbox').fill('회의')
            await page.getByRole('list', { name: TEXT.search.title }).waitFor()
        },
    },
]
