import { launchBrowser } from '../local-hub/browser'
import {
    createRecorder,
    getOutputPath,
    getOverflow,
    listProblems,
    openContext,
    openScreen,
    parseArguments,
    runChecks,
    THEMES,
    watchConsole,
} from './lib.mjs'
import { getScreen, getSite } from './sites.mjs'

const {
    positional: [siteId],
    flags,
} = parseArguments(process.argv.slice(2))
const { site, screens } = getSite(siteId)
const widths = flags.widths?.split(',').map(Number) ?? Object.keys(site.viewports).map(Number)
const themes = flags.themes?.split(',') ?? THEMES
const chosenScreens = flags.screens?.split(',').map((name) => getScreen(screens, name)) ?? screens.filter(({ isSmoke }) => isSmoke)

const browser = await launchBrowser()
const recorder = createRecorder()

const checkScreen = async (screen, width, theme) => {
    const context = await openContext(browser, site, { ...screen, width, theme })
    const page = await context.newPage()
    const messages = watchConsole(page)
    const { status, isReady, prepareError } = await openScreen(page, screen)
    const file = getOutputPath(site, `smoke-${screen.name}-${width}-${theme}.png`)
    await page.screenshot({ path: file })
    const problems = listProblems(context, messages)
    const overflow = await getOverflow(page)
    recorder.record(
        `${screen.name}-${width}-${theme}`,
        `${status} ${new URL(page.url()).pathname}`,
        isReady && !prepareError && problems.length === 0 && overflow === 0,
        {
            isReady,
            prepareError,
            overflow,
            problems,
        },
    )
    await context.close()
}

const checks = Object.fromEntries(
    chosenScreens.map((screen) => [
        screen.name,
        async () => {
            for (const width of widths.filter((item) => screen.isShown?.(item) ?? true)) {
                for (const theme of themes) await checkScreen(screen, width, theme)
            }
        },
    ]),
)

await runChecks(checks, { recorder })
await browser.close()
