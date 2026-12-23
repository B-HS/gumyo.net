// P0-d / P0-e / E-1 dynamic checks: theme precedence, window VirtualScroll + GoToTop, toasts (folder create, visibility toggle, rename).
// Usage: node p0-check.mjs [outFolder]   (servers must be running)
import { attachConsole, consoleErrors, gotoApp, launch, openContext, settle, shotsDir } from './lib.mjs'
import { contentItem } from './screens.mjs'

const outDir = shotsDir(process.argv[2] ?? 'shots-p0')
const report = {}
const browser = await launch()

const htmlState = (page) =>
    page.evaluate(() => ({
        dataTheme: document.documentElement.dataset.theme ?? null,
        className: document.documentElement.className,
        bodyBg: getComputedStyle(document.body).backgroundColor,
        fontFamily: getComputedStyle(document.body).fontFamily,
    }))

for (const [osTheme, stored] of [
    ['dark', 'light'],
    ['light', 'dark'],
]) {
    const context = await openContext(browser, { width: 1280, theme: osTheme, session: null, storage: { theme: stored } })
    const page = await context.newPage()
    await gotoApp(page, '/')
    await settle(page, 500)
    report[`theme-os-${osTheme}-stored-${stored}`] = await htmlState(page)
    await context.close()
}

{
    const context = await openContext(browser, { width: 1280, theme: 'dark', session: null })
    const page = await context.newPage()
    const messages = attachConsole(page)
    await gotoApp(page, '/')
    await settle(page, 600)
    const read = () =>
        page.evaluate(() => {
            const track = document.querySelector('[data-slot=virtual-scroll-track-y]')
            const thumb = document.querySelector('[data-slot=virtual-scroll-thumb-y]')
            const goToTop = document.querySelector('[data-slot=go-to-top]')
            const button = goToTop?.querySelector('button')
            return {
                scrollY: window.scrollY,
                docHeight: document.documentElement.scrollHeight,
                track: track ? { scrollable: track.dataset.scrollable, visible: track.dataset.visible, opacity: getComputedStyle(track).opacity, rect: track.getBoundingClientRect().toJSON() } : null,
                thumb: thumb ? thumb.getBoundingClientRect().toJSON() : null,
                goToTop: goToTop ? { visible: goToTop.dataset.visible, inert: goToTop.inert, opacity: getComputedStyle(goToTop).opacity, ariaLabel: button?.getAttribute('aria-label') } : null,
            }
        })
    const before = await read()
    await page.mouse.wheel(0, 900)
    await page.waitForTimeout(350)
    const afterScroll = await read()
    await page.screenshot({ path: `${outDir}landing-scrolled-1280-dark.png` })
    await page.locator('[data-slot=go-to-top] button').click()
    await page.waitForTimeout(1500)
    const afterClick = await read()
    report.landingScroll = { before, afterScroll, afterClick, consoleErrors: consoleErrors(messages) }
    await context.close()
}

{
    const context = await openContext(browser, { width: 1280, theme: 'light', session: null, locale: 'en' })
    const page = await context.newPage()
    await gotoApp(page, '/')
    await settle(page, 500)
    report.goToTopLabelEn = await page.locator('[data-slot=go-to-top] button').getAttribute('aria-label')
    await context.close()
}

{
    const context = await openContext(browser, { width: 1280, theme: 'dark' })
    const page = await context.newPage()
    const messages = attachConsole(page)
    await gotoApp(page, '/storage')
    await contentItem(page, 'hero-banner.png')
    await settle(page, 600)
    report.storageIndicators = await page.evaluate(() => ({
        docScroll: document.documentElement.scrollHeight - window.innerHeight,
        trackScrollable: document.querySelector('[data-slot=virtual-scroll-track-y]')?.dataset.scrollable ?? null,
        goToTopVisible: document.querySelector('[data-slot=go-to-top]')?.dataset.visible ?? null,
    }))

    const toastTexts = () => page.locator('[data-sonner-toast]').allInnerTexts()
    const waitToast = async (text) => {
        await page.locator('[data-sonner-toast]', { hasText: text }).first().waitFor({ state: 'visible', timeout: 10000 })
        await page.waitForTimeout(300)
    }

    await page.getByRole('button', { name: '새 폴더' }).first().click()
    const dialog = page.getByRole('dialog').first()
    await dialog.waitFor({ state: 'visible' })
    await dialog.locator('input').fill('QA 토스트 폴더')
    await dialog.getByRole('button', { name: '저장' }).click()
    await waitToast('폴더가 생성되었습니다.')
    const folderToast = await toastTexts()
    await page.screenshot({ path: `${outDir}toast-folder-created-1280-dark.png` })
    const toastStyle = await page.locator('[data-sonner-toast]').first().evaluate((element) => {
        const style = getComputedStyle(element)
        return { type: element.dataset.type, borderInlineStartWidth: style.borderInlineStartWidth, borderInlineStartColor: style.borderInlineStartColor, radius: style.borderRadius, rect: element.getBoundingClientRect().toJSON() }
    })

    const card = await contentItem(page, 'hero-banner.png')
    await card.click()
    await page.getByText('상세 정보', { exact: true }).first().waitFor({ state: 'visible', timeout: 15000 })
    await page.locator('span', { hasText: /^공개 전환$/ }).locator('xpath=following-sibling::button').first().click()
    await waitToast('공개 설정이 변경되었습니다.')
    const visibilityToast = await toastTexts()
    await page.screenshot({ path: `${outDir}toast-visibility-1280-dark.png` })

    const target = await contentItem(page, 'README.md')
    await target.click({ button: 'right' })
    await page.getByRole('menuitem', { name: '이름 변경' }).first().click()
    const renameDialog = page.getByRole('dialog').first()
    await renameDialog.waitFor({ state: 'visible' })
    await renameDialog.locator('input').fill('README-renamed.md')
    await renameDialog.getByRole('button', { name: '저장' }).click()
    await waitToast('이름이 변경되었습니다.')
    const renameToast = await toastTexts()
    await page.screenshot({ path: `${outDir}toast-rename-1280-dark.png` })

    report.toasts = { folderToast, toastStyle, visibilityToast, renameToast, consoleErrors: consoleErrors(messages) }
    await context.close()
}

await browser.close()
console.log(JSON.stringify(report, null, 1))
