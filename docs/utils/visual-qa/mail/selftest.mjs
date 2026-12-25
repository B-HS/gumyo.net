import { launch, openContext, gotoApp, measure } from './lib.mjs'
const browser = await launch()
const context = await openContext(browser, { width: 1280, theme: 'dark' })
const page = await context.newPage()
await gotoApp(page, '/ko/mail', { ready: 'main [data-index="0"]' })
await page.evaluate(() => {
    const host = document.createElement('div')
    host.id = 'qa-selftest'
    host.style.cssText = 'position:absolute;left:300px;top:300px;width:400px'
    host.innerHTML = `
      <div style="border-bottom:1px solid #888;height:20px"></div><div style="border-top:1px solid #888;height:20px"></div>
      <div style="box-shadow:0 2px 8px rgba(0,0,0,.4);height:10px;margin-top:8px"></div>
      <div style="border-radius:6px;background:#333;height:10px;margin-top:8px"></div>
      <p style="font-weight:700">bold text</p>
      <div style="overflow:hidden;width:50px;white-space:nowrap">overflowing hidden text that is long</div>`
    document.querySelector('main').appendChild(host)
})
const m = await measure(page)
const hit = (list, needle) => list.some((item) => item.includes(needle))
const checks = {
    doubleBorder: m.doubleBorders.some(
        (item) => item.includes('#888') || item.includes('rgb(136, 136, 136)') || item.includes('height:20px') || item.startsWith('h @'),
    ),
    shadow: hit(m.shadow, 'shadow='),
    radius: hit(m.radius, 'r=6'),
    weight: hit(m.weight, 'bold text'),
    innerOverflow: hit(m.innerOverflow, 'overflowing'),
}
console.log(JSON.stringify(checks), checks.doubleBorder ? '' : JSON.stringify(m.doubleBorders.slice(0, 3)))
await browser.close()
process.exit(Object.values(checks).every(Boolean) ? 0 : 1)
