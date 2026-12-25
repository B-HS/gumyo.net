import { launchBrowser } from '../local-hub/browser'
import { getOutputPath, openContext, openScreen, parseArguments, toPairs } from './lib.mjs'
import { getScreen, getSite } from './sites.mjs'

const DEFAULT_SCALE = 2

const {
    positional: [siteId, screenName, width = '1280', theme, ...area],
    flags,
} = parseArguments(process.argv.slice(2), { lists: ['cookie'] })
const { site, screens } = getSite(siteId)
const screen = getScreen(screens, screenName)
const [x = 0, y = 0, areaWidth = 0, areaHeight = 0] = area.map(Number)

const browser = await launchBrowser()
const context = await openContext(browser, site, {
    ...screen,
    width: Number(width),
    theme,
    cookies: { ...screen.cookies, ...toPairs(flags.cookie) },
    deviceScaleFactor: Number(flags.scale ?? DEFAULT_SCALE),
})
const page = await context.newPage()
await openScreen(page, screen)
const box = await page
    .locator(flags.selector ?? 'body')
    .first()
    .boundingBox()
const clip = { x: box.x + x, y: box.y + y, width: areaWidth || box.width, height: areaHeight || box.height }
const file = getOutputPath(site, `zoom-${[screen.name, width, theme ?? site.defaultTheme, Math.round(clip.x), Math.round(clip.y)].join('-')}.png`)
await page.screenshot({ path: file, clip })
console.log(JSON.stringify({ file, clip }))
await browser.close()
