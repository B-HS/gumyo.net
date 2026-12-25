import { launchBrowser } from '../../local-hub/browser'
import { createRecorder, getBox, listBoxes, measure, parseArguments, readTheme, runChecks, setTheme } from '../lib.mjs'
import { createScene, getBar, getCell, getToday, GROUP_COUNT, openAiPanel, openMenu, readMatrix, REGIONS, SELECTORS } from './lib.mjs'

const { names } = readMatrix(parseArguments(process.argv.slice(2)))
const browser = await launchBrowser()
const recorder = createRecorder()
const scene = createScene({ browser, record: recorder.record })

const DESKTOP_COUNTS = {
    header: 1,
    title: 1,
    aiToggle: 1,
    today: 1,
    previousMonth: 1,
    nextMonth: 1,
    main: 1,
    grid: 1,
    weekdayRow: 1,
    weekday: 7,
    week: 6,
    cell: 42,
    sidebar: 1,
    miniMonth: 1,
    groupSection: 1,
    exportSection: 1,
    groupRow: GROUP_COUNT,
}

const CHECKS = {
    desktop: async () => {
        await scene({ name: 'self', width: 1280 }, async ({ page, check }) => {
            for (const [name, expected] of Object.entries(DESKTOP_COUNTS)) {
                const count = await page.locator(SELECTORS[name]).count()
                check(`선택자 ${name}`, count === expected, `${count} / ${expected}`)
            }
            for (const name of ['bar', 'more']) check(`선택자 ${name}`, (await listBoxes(page, SELECTORS[name])).length > 0)
            check(
                '제목으로 막대를, 날짜로 칸을 찾는다',
                (await getBar(page, '치과 예약').count()) === 1 && (await getCell(page, getToday()).count()) === 1,
            )
            await openAiPanel(page)
            check('선택자 aiPanel', (await page.locator(SELECTORS.aiPanel).count()) === 1)
            check('모양을 재는 도구가 머리말을 찾는다', (await measure(page, { regions: REGIONS })).header?.height === 44)
        })
    },
    mobile: async () => {
        await scene({ name: 'self', width: 380 }, async ({ page, check }) => {
            const menu = await openMenu(page)
            check('좁은 창의 메뉴를 찾는다', menu === SELECTORS.sheetMenu && (await getBox(page, menu)) !== null)
            check('메뉴의 내보내기를 찾는다', (await page.locator(SELECTORS.sheetExportSection).count()) === 1)
        })
    },
    theme: async () => {
        await scene({ name: 'self-theme', width: 1280, theme: 'dark' }, async ({ page, check }) => {
            const before = await readTheme(page)
            await setTheme(page, 'light')
            const after = await readTheme(page)
            check('테마를 바꾸고 읽는다', before.name === 'dark' && after.name === 'light' && before.background !== after.background, {
                before,
                after,
            })
        })
    },
}

await runChecks(CHECKS, { names, recorder })
await browser.close()
