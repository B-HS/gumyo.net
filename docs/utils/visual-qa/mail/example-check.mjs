import { attachConsole, consoleErrors, contextOptionsFor, createRecorder, launch, openContext, openScreen, SHOTS } from './lib.mjs'
import { screenByName } from './screens.mjs'

const only = process.argv.slice(2)
const browser = await launch()
const { results, record } = createRecorder()

const withScreen = async (name, { width, theme = 'dark', coarse = false, cookies = {} }, run) => {
    const screen = screenByName(name)
    const context = await openContext(browser, contextOptionsFor(screen, { width, theme, coarse, extraCookies: cookies }))
    const page = await context.newPage()
    const messages = attachConsole(page, { allowStatus: screen.allowStatus ?? [] })
    const opened = await openScreen(page, screen)
    try {
        await run({ page, context, opened, id: `${name}-${width}-${theme}` })
    } finally {
        const errors = consoleErrors(messages)
        if (errors.length)
            record(
                `${name}-${width}-${theme}`,
                'console-errors',
                false,
                errors
                    .map((item) => item.text)
                    .join(' || ')
                    .slice(0, 300),
            )
        await context.close()
    }
}

const CHECKS = {
    aiPanelWidth: async () => {
        for (const width of [1024, 1280, 1920]) {
            await withScreen('ai-empty', { width }, async ({ page, id }) => {
                const info = await page.evaluate(() => {
                    const aside = document.querySelector('aside[aria-label="AI 어시스턴트"]')?.getBoundingClientRect().width ?? 0
                    const main = document.querySelector('main')?.getBoundingClientRect().width ?? 1
                    const model = document.querySelector('aside[aria-label="AI 어시스턴트"] [aria-label="모델"]')?.getBoundingClientRect().width ?? 0
                    return { aside, ratio: aside / main, model }
                })
                record(
                    id,
                    'ai-panel >= 224px',
                    info.aside >= 224,
                    `aside=${info.aside.toFixed(0)} ratio=${info.ratio.toFixed(3)} modelSelect=${info.model.toFixed(0)}`,
                )
            })
        }
    },
    senderNameNotTruncated: async () => {
        for (const [screen, width] of [
            ['mail-selected', 380],
            ['thread', 380],
            ['detail-wide', 1024],
        ]) {
            await withScreen(screen, { width }, async ({ page, id }) => {
                const names = await page.evaluate(() =>
                    [...document.querySelectorAll('section[aria-label="메일 상세"] span.truncate.text-sm.font-medium')].map((element) => ({
                        text: element.textContent,
                        clipped: element.scrollWidth > element.clientWidth + 1,
                    })),
                )
                const clipped = names.filter((name) => name.clipped)
                record(id, 'sender name fully visible', clipped.length === 0, clipped.map((name) => name.text).join(', '))
            })
        }
    },
    coarseTouchExample: async () => {
        await withScreen('mail', { width: 380, theme: 'light', coarse: true }, async ({ page, id }) => {
            const isCoarse = await page.evaluate(() => matchMedia('(pointer: coarse)').matches)
            record(id, 'pointer: coarse emulated', isCoarse)
            await page.screenshot({ path: `${SHOTS}example-coarse-380-light.png` })
        })
    },
}

for (const [name, run] of Object.entries(CHECKS)) {
    if (only.length && !only.includes(name)) continue
    await run()
}
await browser.close()
for (const item of results) console.log(`${item.status} ${item.id} ${item.check}${item.detail ? ` :: ${item.detail}` : ''}`)
process.exitCode = results.some((item) => item.status === 'FAIL') ? 1 : 0
