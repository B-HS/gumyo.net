// Probe: does double click on a content card still open a folder / image preview at widths where the detail view is a modal Sheet (768-1023)?
// Usage: node probe-dblclick.mjs [width...]   (servers must be running)
import { attachConsole, consoleErrors, launch, openContext, openScreen, settle } from './lib.mjs'
import { contentItem, screenByName } from './screens.mjs'

const widths = process.argv.slice(2).map(Number).filter(Boolean)
const browser = await launch()
const report = []

const currentCrumb = (page) =>
    page.evaluate(() => {
        const nav = document.querySelector('nav[aria-label]')
        return nav?.querySelector('[aria-current="page"]')?.textContent?.trim() ?? null
    })
const openDialogs = (page) =>
    page.evaluate(() =>
        [...document.querySelectorAll('[role=dialog],[role=alertdialog]')].map((element) => (element.querySelector('h2,[id$=title]')?.textContent ?? element.textContent ?? '').trim().slice(0, 40)),
    )

for (const width of widths.length ? widths : [800, 1000, 1024, 1280]) {
    for (const mode of ['playwright-dblclick', 'human-120ms']) {
        for (const target of ['프로젝트', 'hero-banner.png']) {
            const context = await openContext(browser, { width, theme: 'light' })
            const page = await context.newPage()
            const messages = attachConsole(page)
            await openScreen(page, { ...screenByName('storage-root'), prepare: undefined })
            const item = await contentItem(page, target)
            const box = await item.boundingBox()
            const x = box.x + box.width / 2
            const y = box.y + box.height / 2
            if (mode === 'playwright-dblclick') await page.mouse.dblclick(x, y)
            else {
                await page.mouse.click(x, y)
                await page.waitForTimeout(120)
                await page.mouse.click(x, y)
            }
            await settle(page, 900, 4000)
            report.push({ width, mode, target, crumb: await currentCrumb(page), dialogs: await openDialogs(page), errors: consoleErrors(messages).length })
            await context.close()
        }
    }
}
await browser.close()
console.log(JSON.stringify(report, null, 1))
