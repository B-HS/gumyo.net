import { launchBrowser } from '../local-hub/browser'
import { createRecorder, getOutputPath, listProblems, openContext, openScreen, parseArguments, readTheme, runChecks, watchConsole } from './lib.mjs'
import { getSite } from './sites.mjs'

const GO_TO_TOP = '[data-slot=go-to-top]'
const LOW_WINDOW_HEIGHT = 500
const SCROLL_SETTLE_MS = 1500

const {
    positional: [siteId, ...names],
    flags,
} = parseArguments(process.argv.slice(2))
const { site } = getSite(siteId)
const path = flags.path ?? '/'

const browser = await launchBrowser()
const recorder = createRecorder()

const openPage = async (options) => {
    const context = await openContext(browser, site, { isSignedIn: false, ...options })
    const page = await context.newPage()
    const messages = watchConsole(page)
    const { isReady } = await openScreen(page, { path })
    if (!isReady) throw new Error(`화면이 그려지지 않았다: ${page.url()}`)
    return { context, page, messages }
}

const CHECKS = {
    storedThemeWins: async () => {
        for (const [systemTheme, storedTheme] of [
            ['dark', 'light'],
            ['light', 'dark'],
        ]) {
            const { context, page } = await openPage({ theme: systemTheme, storage: { theme: storedTheme } })
            const theme = await readTheme(page)
            recorder.record(`system-${systemTheme}`, '저장한 테마가 운영체제의 테마보다 앞선다', theme.name === storedTheme, theme)
            await context.close()
        }
    },
    goToTop: async () => {
        const { context, page, messages } = await openPage({ height: LOW_WINDOW_HEIGHT })
        const readScroll = () => page.evaluate(() => window.scrollY)
        const readIsShown = () => page.evaluate((selector) => document.querySelector(selector)?.dataset.visible === 'true', GO_TO_TOP)

        recorder.record('go-to-top', '맨 위에서는 버튼이 보이지 않는다', !(await readIsShown()))
        await page.mouse.wheel(0, 900)
        await page.waitForTimeout(SCROLL_SETTLE_MS)
        recorder.record('go-to-top', '내리면 버튼이 보인다', (await readScroll()) > 0 && (await readIsShown()), `scrollY=${await readScroll()}`)
        await page.screenshot({ path: getOutputPath(site, 'go-to-top.png') })
        await page.locator(`${GO_TO_TOP} button`).click()
        await page.waitForTimeout(SCROLL_SETTLE_MS)
        recorder.record('go-to-top', '누르면 맨 위로 간다', (await readScroll()) === 0, `scrollY=${await readScroll()}`)
        const problems = listProblems(context, messages)
        recorder.record('go-to-top', '콘솔 오류와 실패한 요청이 없다', problems.length === 0, problems.join(' || '))
        await context.close()
    },
}

await runChecks(CHECKS, { names, recorder })
await browser.close()
