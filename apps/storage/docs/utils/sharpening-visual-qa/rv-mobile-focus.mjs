import { launch, openContext, openScreen } from './lib.mjs'
import { screenByName } from './screens.mjs'

const OUT = '/private/tmp/claude-501/s/729188394347/scratchpad/rv-mobile/focus'
const browser = await launch()
const results = []
for (const [width, theme] of [[380, 'dark'], [380, 'light'], [768, 'dark'], [768, 'light']]) {
    const context = await openContext(browser, { width, theme })
    const page = await context.newPage()
    await openScreen(page, screenByName('storage-root'))
    const seen = []
    for (let index = 0; index < 22; index += 1) {
        await page.keyboard.press('Tab')
        await page.waitForTimeout(120)
        const info = await page.evaluate(() => {
            const el = document.activeElement
            if (!el) return null
            const r = el.getBoundingClientRect()
            const cs = getComputedStyle(el)
            return { tag: el.tagName, label: el.getAttribute('aria-label') ?? (el.textContent ?? '').trim().slice(0, 24), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), outline: `${cs.outlineStyle} ${cs.outlineWidth} ${cs.outlineColor} off ${cs.outlineOffset}`, border: cs.borderColor, bg: cs.backgroundColor }
        })
        seen.push(info)
        if (info && [3, 5, 9, 12, 16, 20].includes(index)) {
            const clip = { x: Math.max(0, info.x - 12), y: Math.max(0, info.y - 12), width: Math.min(width - Math.max(0, info.x - 12), info.w + 24), height: info.h + 24 }
            await page.screenshot({ path: `${OUT}/f-${width}-${theme}-${index}.png`, clip })
        }
    }
    results.push({ width, theme, seen })
    await context.close()
}
await browser.close()
console.log(JSON.stringify(results, null, 1))
