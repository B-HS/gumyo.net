import { launch, openContext, openScreen, gotoApp } from '../lib.mjs'
import { contentItem, screenByName } from '../screens.mjs'

const browser = await launch()
const out = {}
const root = { ...screenByName('storage-root'), prepare: undefined }
{
    const context = await openContext(browser, { width: 1280, theme: 'light' })
    const page = await context.newPage()
    await openScreen(page, root)
    // tree file selected
    const treeFile = page.locator('aside[aria-label] button', { hasText: '기획안.docx' }).first()
    if (await treeFile.count()) {
        await treeFile.click()
        await page.waitForTimeout(500)
        out.treeFileSelected = await treeFile.getAttribute('data-selected')
    } else out.treeFileSelected = 'not found'
    // image preview close flash
    await page.keyboard.press('Escape')
    const hero = await contentItem(page, 'hero-banner.png')
    await hero.click({ button: 'right' })
    await page.waitForTimeout(300)
    const prev = page.getByRole('menuitem', { name: /미리보기/ })
    if (await prev.count()) {
        await prev.click()
        await page.waitForTimeout(1500)
        await page.keyboard.press('Escape')
        const samples = []
        for (let i = 0; i < 6; i++) {
            samples.push(await page.evaluate(() => { const d = document.querySelector('[role=dialog]'); return d ? d.textContent.slice(0, 40) : 'gone' }))
            await page.waitForTimeout(25)
        }
        out.previewClose = samples
    }
    // create folder cancel keeps text
    await page.getByRole('button', { name: '새 폴더' }).first().click()
    await page.waitForTimeout(400)
    await page.locator('#folder-name-input').fill('abc')
    await page.getByRole('button', { name: '취소' }).click()
    await page.waitForTimeout(400)
    await page.getByRole('button', { name: '새 폴더' }).first().click()
    await page.waitForTimeout(400)
    out.createFolderAfterCancel = await page.locator('#folder-name-input').inputValue()
    await context.close()
}
{
    const context = await openContext(browser, { width: 1280, theme: 'light', cookies: { mock_delay: '2500', mock_delay_on: 'assets' } })
    const page = await context.newPage()
    await gotoApp(page, '/storage', { timeout: 60000 })
    await page.waitForTimeout(5000)
    const text = () => page.evaluate(() => document.querySelector('nav[aria-label="페이지 이동"] p')?.textContent)
    out.pagBefore = await text()
    await page.getByRole('button', { name: '다음 쪽' }).click().catch(async () => page.locator('nav[aria-label="페이지 이동"] button').nth(1).click())
    await page.waitForTimeout(500)
    out.pagLoading = await text()
    await page.waitForTimeout(3500)
    out.pagAfter = await text()
    await context.close()
}
{
    const context = await openContext(browser, { width: 568, height: 320, theme: 'dark' })
    const page = await context.newPage()
    await gotoApp(page, '/mypage', { ready: 'main input', timeout: 60000 })
    await page.waitForTimeout(800)
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    await page.waitForTimeout(1200)
    out.mypage568 = await page.evaluate(() => {
        const g = document.querySelector('[data-slot=go-to-top]')
        const btns = [...document.querySelectorAll('main button')].map((b) => [b.textContent.trim(), ...Object.values(b.getBoundingClientRect().toJSON()).slice(0, 4).map(Math.round)])
        return { scroll: document.documentElement.scrollHeight - innerHeight, gotop: g && [g.dataset.visible, ...Object.values(g.getBoundingClientRect().toJSON()).slice(0, 4).map(Math.round)], btns }
    })
    // blank name save
    const input = page.locator('main input').first()
    await input.fill('   ')
    out.saveDisabledBlank = await page.locator('main button', { hasText: '저장' }).isDisabled().catch(() => 'na')
    await context.close()
}
await browser.close()
console.log(JSON.stringify(out, null, 1))
