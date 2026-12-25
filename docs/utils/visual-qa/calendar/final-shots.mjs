import { launchBrowser } from '../../local-hub/browser'
import { createRecorder, parseArguments, runChecks } from '../lib.mjs'
import { createScene, findEmptyDate, listFieldErrors, press, pressBar, pressCell, pressSave, readMatrix, SELECTORS, TEXT } from './lib.mjs'
import { SCREENS } from './screens.mjs'

const { names } = readMatrix(parseArguments(process.argv.slice(2)))
const browser = await launchBrowser()
const recorder = createRecorder()
const scene = createScene({ browser, record: recorder.record })

const openEventMenu = async (page) => {
    await pressBar(page, '치과 예약', { button: 'right' })
    await page.locator(SELECTORS.menu).waitFor()
}

const openEmptyForm = async (page) => {
    await pressCell(page, await findEmptyDate(page), { clickCount: 2 })
    await pressSave(page, SELECTORS.dialog)
    if ((await listFieldErrors(page, SELECTORS.dialog)).length !== 1) throw new Error('빈 제목의 오류가 나오지 않았다')
}

const STATES = {
    'event-form': { prepare: openEmptyForm },
    'event-menu': { prepare: openEventMenu },
    'event-edit': {
        prepare: async (page) => {
            await openEventMenu(page)
            await press(page, SELECTORS.menu, TEXT.event.edit, 'menuitem')
            await page.locator(SELECTORS.popover).waitFor()
        },
    },
    'group-menu': {
        prepare: async (page) => {
            await page.locator(`${SELECTORS.sidebar} [data-group-id="grp-personal"]`).click({ button: 'right' })
            await page.locator(SELECTORS.menu).waitFor()
        },
    },
}

const SHOTS = [
    ['calendar', 1280, 'dark'],
    ['calendar', 1280, 'light'],
    ['calendar', 380, 'dark'],
    ['calendar', 380, 'light'],
    ['calendar', 1920, 'dark'],
    ['calendar-ai-chat', 1280, 'dark'],
    ['calendar-ai-chat', 1280, 'light'],
    ['calendar-ai-chat', 1024, 'dark'],
    ['calendar-day', 380, 'light'],
    ['calendar-detail', 1280, 'light'],
    ['calendar-error', 1280, 'dark'],
    ['calendar-error', 380, 'light'],
    ['calendar-menu', 380, 'dark'],
    ['calendar-search', 1280, 'dark'],
    ['event-form', 1280, 'light'],
    ['event-menu', 1280, 'dark'],
    ['event-edit', 1280, 'dark'],
    ['group-menu', 1280, 'dark'],
    ['home', 1280, 'dark'],
    ['home', 380, 'light'],
    ['login', 380, 'dark'],
]

const checks = Object.fromEntries(
    SHOTS.map(([name, width, theme]) => [
        `${name}-${width}-${theme}`,
        async () => {
            const { prepare, name: _name, ...options } = SCREENS.find((screen) => screen.name === name) ?? STATES[name]
            await scene({ ...options, name: `final-${name}`, width, theme }, async ({ page, shoot }) => {
                await prepare?.(page)
                await page.mouse.move(0, page.viewportSize().height - 1)
                await page.waitForTimeout(300)
                await shoot()
            })
        },
    ]),
)

await runChecks(checks, { names, recorder })
await browser.close()
