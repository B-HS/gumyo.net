// Usage: node shot.mjs <screen-name | /path> <width> <dark|light> [out-name] [--full] [--coarse] [--no-prepare]
//        [--session user|expired|-] [--cookie k=v]... [--storage k=v]... [--wait <css>] [--click <css>] [--scale 2] [--out <folder>]
// Screen names come from screens.mjs. A /path opens that URL as-is (logged in unless --session -).
import { attachConsole, consoleErrors, contextOptionsFor, launch, measure, openContext, openScreen, settle, shotsDir, touchTargets } from './lib.mjs'
import { screenByName } from './screens.mjs'

const argv = process.argv.slice(2)
const positional = []
const flags = { cookie: [], storage: [] }
for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]
    if (!arg.startsWith('--')) {
        positional.push(arg)
        continue
    }
    const key = arg.slice(2)
    if (['full', 'coarse', 'no-prepare', 'measure'].includes(key)) flags[key] = true
    else if (key === 'cookie' || key === 'storage') flags[key].push(argv[++index])
    else flags[key] = argv[++index]
}
const [target, widthArg = '1280', theme = 'light', outName] = positional
if (!target) {
    console.error('usage: node shot.mjs <screen|/path> <width> <dark|light> [out-name] [flags]')
    process.exit(1)
}
const width = Number(widthArg)
const toPairs = (list) => Object.fromEntries(list.map((pair) => [pair.slice(0, pair.indexOf('=')), pair.slice(pair.indexOf('=') + 1)]))
const base = target.startsWith('/') ? { name: 'path', path: target } : screenByName(target)
if (!base) {
    console.error(`unknown screen: ${target}`)
    process.exit(1)
}
const screen = { ...base, ...(flags['no-prepare'] ? { prepare: undefined } : {}), ...(flags.wait ? { ready: flags.wait } : {}) }
if (flags.session) screen.session = flags.session === '-' ? null : flags.session

const browser = await launch()
const options = contextOptionsFor(screen, { width, theme, coarse: !!flags.coarse, extraCookies: toPairs(flags.cookie) })
options.storage = { ...options.storage, ...toPairs(flags.storage) }
if (flags.scale) options.deviceScaleFactor = Number(flags.scale)
const context = await openContext(browser, options)
const page = await context.newPage()
const messages = attachConsole(page, { allowStatus: screen.allowStatus ?? [] })
const { response, isReady, prepareError } = await openScreen(page, screen)
if (flags.click) {
    await page.locator(flags.click).first().click()
    await settle(page, 500)
}
const name = outName ?? `${target.startsWith('/') ? `path${target.replace(/[^a-z0-9]+/gi, '-')}` : target}-${width}-${theme}`
const file = `${shotsDir(flags.out)}${name}.png`
const metrics = flags.measure ? await measure(page) : null
const touch = flags.measure && flags.coarse ? await touchTargets(page) : null
await page.screenshot({ path: file, fullPage: !!flags.full })
console.log(
    JSON.stringify(
        {
            file,
            url: page.url(),
            status: response?.status(),
            isReady,
            prepareError,
            consoleErrors: consoleErrors(messages),
            consoleWarnings: messages.filter((item) => item.type === 'warning').map((item) => item.text),
            blocked: [...new Set(context.qa.blocked.map((item) => `${item.host}${item.path}`))],
            ...(metrics ? { metrics } : {}),
            ...(touch ? { touch } : {}),
        },
        null,
        1,
    ),
)
await browser.close()
