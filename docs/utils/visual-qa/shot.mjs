import { launchBrowser } from '../local-hub/browser'
import { getOutputPath, getOverflow, listProblems, measure, openContext, openScreen, parseArguments, settle, toPairs, watchConsole } from './lib.mjs'
import { getScreen, getSite } from './sites.mjs'

const {
    positional: [siteId, screenName, width = '1280', theme, fileName],
    flags,
} = parseArguments(process.argv.slice(2), { switches: ['full', 'coarse', 'measure', 'signed-out'], lists: ['cookie'] })
const { site, screens } = getSite(siteId)
const screen = getScreen(screens, screenName)

const browser = await launchBrowser()
const context = await openContext(browser, site, {
    ...screen,
    width: Number(width),
    theme,
    coarse: flags.coarse,
    cookies: { ...screen.cookies, ...toPairs(flags.cookie) },
    ...(flags['signed-out'] && { isSignedIn: false }),
})
const page = await context.newPage()
const messages = watchConsole(page)
const opened = await openScreen(page, screen)
if (flags.click) {
    await page.locator(flags.click).first().click()
    await settle(page)
}
const file = getOutputPath(site, `${fileName ?? ['shot', screen.name, width, theme ?? site.defaultTheme].join('-')}.png`)
await page.screenshot({ path: file, fullPage: flags.full })
console.log(
    JSON.stringify(
        {
            file,
            url: page.url(),
            ...opened,
            overflow: await getOverflow(page),
            problems: listProblems(context, messages),
            blocked: context.qa.blocked,
            ...(flags.measure && { measure: await measure(page) }),
        },
        null,
        2,
    ),
)
await browser.close()
