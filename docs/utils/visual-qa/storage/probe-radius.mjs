// Probe: lists every painted element with a non-zero corner radius, elevation / ring shadow, or weight above 500 on one screen,
// so the measure() classification (control 2 / thumb 1 / structure 0, shadow owners, weight <= 600) can be checked by eye.
// Usage: bun --no-env-file storage/probe-radius.mjs <screen> <width> <theme>
import { launchBrowser } from '../../local-hub/browser'
import { openContext, openScreen } from './lib.mjs'
import { screenByName } from './screens.mjs'

const [name = 'storage-list-selected', width = '1280', theme = 'dark'] = process.argv.slice(2)
const screen = screenByName(name)
const browser = await launchBrowser()
const context = await openContext(browser, { ...screen, width: Number(width), theme })
const page = await context.newPage()
await openScreen(page, screen)
const found = await page.evaluate(() => {
    const rows = []
    for (const element of document.body.querySelectorAll('*')) {
        const rect = element.getBoundingClientRect()
        const style = getComputedStyle(element)
        if (!rect.width || !rect.height || style.display === 'none' || style.visibility === 'hidden') continue
        const radius = Math.max(
            ...[style.borderTopLeftRadius, style.borderTopRightRadius, style.borderBottomLeftRadius, style.borderBottomRightRadius].map(parseFloat),
        )
        const weight = Number(style.fontWeight)
        const hasText = [...element.childNodes].some((node) => node.nodeType === 3 && node.textContent.trim())
        const key = `${element.tagName.toLowerCase()}[${element.getAttribute('data-slot') ?? ''}]${element.getAttribute('data-size') ? `(${element.getAttribute('data-size')})` : ''}`
        if (radius > 0) rows.push(`radius ${radius} ${key}`)
        if (style.boxShadow !== 'none') rows.push(`shadow ${key} ${style.boxShadow.slice(0, 80)}`)
        if (hasText && weight > 500) rows.push(`weight ${weight} ${key} "${element.textContent.trim().slice(0, 20)}"`)
    }
    return rows
})
const counts = {}
for (const row of found) counts[row] = (counts[row] ?? 0) + 1
console.log(
    Object.entries(counts)
        .map(([row, count]) => `${count}x ${row}`)
        .join('\n'),
)
await browser.close()
