import { launch, openContext, openScreen, settle } from '../lib.mjs'
import { contentItem, screenByName } from '../screens.mjs'

const browser = await launch()
const out = {}
const root = { ...screenByName('storage-root'), prepare: undefined }

{
    const context = await openContext(browser, { width: 1280, theme: 'dark' })
    const page = await context.newPage()
    await openScreen(page, root)
    out.geom1280 = await page.evaluate(() => {
        const r = (el) => el && el.getBoundingClientRect()
        const header = document.querySelector('header')
        const headerCells = [...(header?.querySelectorAll('button,a,[data-slot]') ?? [])].map((e) => [e.getAttribute('aria-label') ?? e.textContent?.trim().slice(0, 10), Math.round(r(e).x), Math.round(r(e).width)]).filter((x) => x[1] > 1100)
        const section = document.querySelector('section[aria-label]')
        const bar = section.querySelector(':scope > .h-sub-bar')
        const barCells = [...bar.querySelectorAll('button')].map((e) => [e.getAttribute('aria-label'), Math.round(r(e).x), Math.round(r(e).width)])
        const quota = document.querySelector('aside [role=progressbar]')?.closest('div.flex.shrink-0')
        const pag = document.querySelector('nav[aria-label="페이지 이동"]')
        const grid = section.querySelector('.grid')
        const cards = grid ? [...grid.children] : []
        const lastCardRight = Math.max(...cards.map((c) => r(c).right))
        return { headerCells, barCells, quotaTop: r(quota)?.top, quotaH: r(quota)?.height, pagTop: r(pag)?.top, gridRight: r(grid)?.right, lastCardRight, cardCount: cards.length }
    })
    const item = await contentItem(page, '프로젝트')
    const box = await item.boundingBox()
    await page.mouse.dblclick(box.x + box.width / 2, box.y + box.height / 2)
    await settle(page, 900, 4000)
    out.folder1280 = await page.evaluate(() => {
        const r = (el) => el.getBoundingClientRect()
        const grid = document.querySelector('section[aria-label] .grid')
        const cards = [...grid.children]
        return { gridRight: r(grid).right, lastCardRight: Math.max(...cards.map((c) => r(c).right)), cardCount: cards.length, gridBorderTop: getComputedStyle(grid).borderTopWidth }
    })
    // context menu rename focus
    await page.goto('http://localhost:3977/storage')
    await settle(page, 1500, 6000)
    const readme = await contentItem(page, 'README.md')
    await readme.click({ button: 'right' })
    await page.waitForTimeout(400)
    await page.getByRole('menuitem', { name: /이름 변경/ }).click()
    await page.waitForTimeout(600)
    out.renameFocus = await page.evaluate(() => ({ tag: document.activeElement?.tagName, label: document.activeElement?.getAttribute('aria-label'), id: document.activeElement?.id }))
    await context.close()
}
{
    const context = await openContext(browser, { width: 600, theme: 'light' })
    const page = await context.newPage()
    await openScreen(page, root)
    await page.getByRole('button', { name: '폴더 목록 열기' }).click()
    await page.waitForTimeout(600)
    await page.setViewportSize({ width: 1100, height: 800 })
    await page.waitForTimeout(800)
    out.treeSheetResize = await page.evaluate(() => ({
        overlay: [...document.querySelectorAll('[data-slot=sheet-overlay]')].map((e) => getComputedStyle(e).display),
        content: [...document.querySelectorAll('[data-slot=sheet-content]')].map((e) => getComputedStyle(e).display),
        bodyPE: getComputedStyle(document.body).pointerEvents,
    }))
    await context.close()
}
{
    const context = await openContext(browser, { width: 380, theme: 'light' })
    const page = await context.newPage()
    await openScreen(page, { ...screenByName('storage-folder') })
    out.crumb380 = await page.evaluate(() => {
        const nav = document.querySelector('nav[aria-label="경로"], section nav')
        const cur = nav.querySelector('[aria-current=page]')
        const toggles = [...document.querySelectorAll('[data-slot=toggle-group-item]')].map((e) => Math.round(e.getBoundingClientRect().width))
        return { navW: nav.clientWidth, scrollW: nav.scrollWidth, scrollLeft: nav.scrollLeft, cur: cur?.textContent, curLeft: cur?.getBoundingClientRect().left, navRight: nav.getBoundingClientRect().right, toggles, crumbBtnH: nav.querySelector('button')?.getBoundingClientRect().height }
    })
    await context.close()
}
await browser.close()
console.log(JSON.stringify(out, null, 1))
