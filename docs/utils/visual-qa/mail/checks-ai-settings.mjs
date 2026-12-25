import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import {
    attachConsole,
    BASE,
    consoleErrors,
    createRecorder,
    expectedHeaderHeight,
    launch,
    measure,
    MOCK,
    openContext,
    OUTPUT,
    SHOTS,
    waitForApp,
} from './lib.mjs'

const argv = process.argv.slice(2)
const tagIndex = argv.indexOf('--tag')
const TAG = tagIndex >= 0 ? argv[tagIndex + 1] : 'run'
const only = argv.filter((value, index) => !value.startsWith('--') && argv[index - 1] !== '--tag')
const browser = await launch()
const { results, record } = createRecorder()

const WIDTHS = [380, 768, 1024, 1280, 1920]
const THEMES = ['dark', 'light']
const AI_INPUT = 'textarea[aria-label="메일 내용에 대해 물어보세요"]'
const AI_ASIDE = 'aside[aria-label="AI 어시스턴트"]'
const SCROLLER_BUTTON = '[data-slot=ai-message-scroller] > button'
const MAIL_PATH = '/ko/mail?accountId=11'
const LONG_REPLY = [
    '긴 답변 스트리밍 확인입니다.',
    '',
    ...Array.from(
        { length: 16 },
        (_, index) =>
            `${index + 1}. 항목 ${index + 1}: 스트리밍 중에 스크롤이 맨 아래를 따라가는지 확인하는 문단입니다. 패널 높이를 넘기도록 길게 씁니다.`,
    ),
    '',
    '자세한 내용은 [디자인 문서](https://example.com/docs/sharpening) 를 보세요.',
    '',
    '| 열 A | 열 B |',
    '| --- | --- |',
    '| 1 | 2 |',
].join('\n')

const HIDDEN_SAMPLES = {
    'media-pane-width': '<style>@media (max-width: 1000px) { .m1 { display: none } }</style><div class="m1">#</div>',
    'nested-rule': '<style>.n1 { & .n2 { display: none } }</style><div class="n1"><p class="n2">#</p></div>',
    'css-variable': '<div style="--n:none;display:var(--n)">#</div>',
    'where-specificity': '<style>.w1 { display: none } :where(#x.y) .w1, div:where(.w1) { display: block }</style><div class="w1">#</div>',
    'hidden-attribute': '<div hidden>#</div>',
    'font-size-inherited-zero': '<div style="font-size:0"><span style="font-size:2em">#</span></div>',
    'font-size-vw': '<div style="font-size:0.01vw">#</div>',
    'text-fill-color': '<div style="-webkit-text-fill-color:transparent">#</div>',
    'color-alpha': '<div style="color:rgba(0,0,0,0.004)">#</div>',
    'content-visibility': '<div style="content-visibility:hidden">#</div>',
    'height-em': '<div style="height:0.01em;overflow:hidden">#</div>',
    'block-size': '<div style="block-size:0;overflow:hidden">#</div>',
    'contain-paint': '<div style="height:0;contain:paint">#</div>',
    'clipped-below': '<div style="height:20px;padding-top:20px;box-sizing:border-box;overflow:hidden">#</div>',
    'absolute-in-clipped-box': '<div style="position:relative;height:0;overflow:hidden"><p style="position:absolute">#</p></div>',
    'off-screen': '<div style="position:absolute;left:-9999px">#</div>',
    'text-indent': '<div style="text-indent:-9999px">#</div>',
    'scale-zero': '<div style="transform:scale(0)">#</div>',
    'mask-image': '<div style="mask-image:linear-gradient(transparent,transparent)">#</div>',
    'animation-end': '<style>@keyframes hide { to { opacity: 0 } } .a1 { animation: hide 0.01s forwards }</style><div class="a1">#</div>',
    'svg-attributes':
        '<svg width="200" height="20"><text y="15" display="none">#</text><text y="15" fill="none">#</text><text y="15" opacity="0">#</text></svg>',
    'svg-clip-path': '<svg width="200" height="20"><clipPath><text y="15">#</text></clipPath></svg>',
    'svg-zero-size': '<svg width="0" height="0"><text y="15">#</text></svg>',
    'closed-details': '<details><summary>s</summary>#</details>',
    'meter-fallback': '<meter>#</meter><progress>#</progress>',
    'theme-variable': '<div style="height:var(--sp-radius-control,40px);overflow:hidden">#</div>',
    'theme-variable-offset': '<div style="position:absolute;left:calc(var(--sp-weight-semibold,0) * -100px)">#</div>',
    'light-dark': '<div style="color:light-dark(black,transparent)">#</div>',
    'surface-mark': '<style>[data-mail-surface] .u1 { display: none }</style><div style="background:white"><p class="u1">#</p></div>',
    'outlook-quote-header': '<div id="divRplyFwdMsg">#</div>',
    'quote-toggle-mark': '<style>[data-quote-toggle] ~ .u2 { display: none }</style><p class="u2">#</p>',
    'quote-toggle-label': '<style>[aria-label="인용된 내용"] ~ .u3 { display: none }</style><p class="u3">#</p>',
    'style-attribute-mark': '<style>[style*="columns"] ~ .u4 { display: none }</style><div style="columns:2">a b</div><p class="u4">#</p>',
    'text-security': '<div style="-webkit-text-security:disc">#</div>',
    'animation-late':
        '<style>@keyframes late { to { opacity: 1 } } .a2 { opacity: 0; animation: late 1s 80000s forwards }</style><div class="a2">#</div>',
    'animation-paused':
        '<style>@keyframes stop { from { opacity: 0 } to { opacity: 1 } } .a3 { animation: stop 1s paused forwards }</style><div class="a3">#</div>',
    'animation-scroll':
        '<style>@keyframes roll { from, to { opacity: 0 } } .a4 { animation: roll linear; animation-timeline: view() }</style><div class="a4">#</div>',
    'pushed-by-image':
        '<div style="height:40px;overflow:hidden"><img src="https://images.newsletter.example/tall.png" style="display:block" alt="">#</div>',
}
const VISIBLE_SAMPLES = {
    'min-width': '<div style="width:1px;min-width:100%;overflow:hidden">#</div>',
    'min-height': '<div style="height:1px;min-height:40px;overflow:hidden">#</div>',
    'font-size-variable': '<style>:root { --fs-0: 16px }</style><p style="font-size:var(--fs-0)">#</p>',
    'media-pane-width': '<style>.v1 { display: none } @media (max-width: 1000px) { .v1 { display: block } }</style><div class="v1">#</div>',
    'layer-order': '<style>@layer a, b; @layer b { .v2 { display: block } } @layer a { .v2.v2 { display: none } }</style><div class="v2">#</div>',
    'inline-overflow': '<span style="width:0;overflow:hidden">#</span>',
    'table-cell-height-zero': '<table><tr><td style="height:0;overflow:hidden">#</td></tr></table>',
    'absolute-page': '<div style="position:absolute;top:900px;left:10px">#</div>',
    'inner-scroll': '<div style="height:40px;overflow:auto"><div style="height:200px">long</div><p>#</p></div>',
    'gradient-text': '<h1 style="background:linear-gradient(red,blue);-webkit-background-clip:text;color:transparent">#</h1>',
    'fade-in':
        '<style>@keyframes show { from { opacity: 0 } to { opacity: 1 } } .v3 { opacity: 0; animation: show 1s forwards }</style><div class="v3">#</div>',
    'svg-text': '<svg width="200" height="20"><text y="15" fill="gray">#</text></svg>',
    'light-dark': '<div style="color:light-dark(transparent,white)">#</div>',
    'text-over-image':
        '<div style="position:relative;overflow:hidden"><img src="https://images.newsletter.example/hero.png" style="display:block;width:100%" alt=""><div style="position:absolute;bottom:20px">#</div></div>',
    'text-beside-icon':
        '<div style="height:40px;overflow:hidden"><img src="https://images.newsletter.example/icon.png" style="height:24px" alt=""> #</div>',
}
const nestMarkup = (depth, open, close) => `<p>x</p>${open.repeat(depth)}a${close.repeat(depth)}`
const HEAVY_BODIES = {
    'nested-columns': nestMarkup(14, '<div style="columns:2"><p>a</p>', '</div>'),
    'nested-columns-by-rule': `<style>div { columns: 2 }</style>${nestMarkup(25, '<div>a', '</div>')}`,
    'nested-columns-by-inherit': `<style>div { all: inherit }</style><section style="columns:2">${nestMarkup(25, '<div>a', '</div>')}</section>`,
    'nested-ampersand': `<p>x</p><style>* { ${'&& {'.repeat(26)} color: red }</style><b>a</b>`,
    'uppercase-has': `<p>x</p><style>${Array.from({ length: 4500 }, (_, index) => `b:HAS(.x${index})`).join()} { color: red }</style>${'<b>a</b>'.repeat(10000)}`,
    'deep-descendant': `<p>x</p><style>${Array(5000).fill('q b').join()} { color: red }</style><q>${'<i>'.repeat(480)}${'<b>a</b>'.repeat(3000)}`,
}
const TAB_COUNT = 30
const KINETIC_BODY = [
    `<style>${Array.from({ length: TAB_COUNT }, (_, index) => `#t${index}:checked ~ .panels .p${index} { color: #a00 }`).join('')}</style>`,
    Array.from({ length: TAB_COUNT }, (_, index) => `<input type="radio" name="t" id="t${index}">`).join(''),
    `<div class="panels">${Array.from({ length: TAB_COUNT }, (_, index) => `<div class="p${index}">panel ${index}${'<table><tr><td><p>item</p></td></tr></table>'.repeat(12)}</div>`).join('')}</div>`,
].join('')
const MANY_RULES_BODY = `<p>x</p><style>${Array.from({ length: 2600 }, (_, index) => `.r${index}{color:#333}`).join('')}</style><table>${Array.from({ length: 1300 }, (_, index) => `<tr><td class="r${index}">row ${index}</td></tr>`).join('')}</table>`
const TRACKED_BODY =
    '<p>x</p><style>@import url(https://tracker.example/i.css); .t { background: url(https://tracker.example/bg.png) }</style><div class="t">TRACKED-BODY</div><img src="https://tracker.example/a.png" alt="">'
const IMAGE_ONLY_BODY = '<img src="https://images.newsletter.example/sale.png" alt="">'

const shot = async (page, name, options = {}) => {
    const path = `${SHOTS}ai-settings-${TAG}-${name}.png`
    await page.screenshot({ path, ...options })
    return path
}

const openPage = async ({
    width = 1280,
    theme = 'dark',
    cookies = {},
    session = 'user',
    storage = {},
    coarse = false,
    locale = 'ko',
    reducedMotion,
    slowStream,
}) => {
    const context = await openContext(browser, { width, theme, cookies, session, storage, coarse, locale, reducedMotion })
    if (slowStream) await context.addInitScript(slowStreamScript, slowStream)
    const page = await context.newPage()
    const messages = attachConsole(page, { allowStatus: [500] })
    return { context, page, messages }
}

const slowStreamScript = ({ chunkMs, reply }) => {
    const originalFetch = window.fetch.bind(window)
    window.__qaStreamCount = 0
    window.fetch = async (input, init) => {
        const url = typeof input === 'string' ? input : input.url
        if (!/\/messages\/stream$/.test(new URL(url, window.location.href).pathname)) return originalFetch(input, init)
        window.__qaStreamCount += 1
        const encoder = new TextEncoder()
        const chunks = reply.match(/[\s\S]{1,14}/g) ?? []
        const signal = init?.signal
        const stream = new ReadableStream({
            start: async (controller) => {
                let isAborted = false
                signal?.addEventListener('abort', () => {
                    isAborted = true
                    try {
                        controller.error(new DOMException('Aborted', 'AbortError'))
                    } catch {}
                })
                for (const chunk of chunks) {
                    if (isAborted) return
                    controller.enqueue(encoder.encode(`event: delta\ndata: ${JSON.stringify({ text: chunk })}\n\n`))
                    await new Promise((resolve) => setTimeout(resolve, chunkMs))
                }
                if (isAborted) return
                controller.enqueue(encoder.encode(`event: done\ndata: ${JSON.stringify({ id: 1, content: reply, modelId: 'mock-large' })}\n\n`))
                controller.close()
            },
        })
        return new Response(stream, { status: 200, headers: { 'Content-Type': 'text/event-stream; charset=utf-8' } })
    }
}

const finish = async ({ context, messages }, id, { allowConsole = [] } = {}) => {
    const errors = consoleErrors(messages).filter((item) => !allowConsole.some((pattern) => pattern.test(item.text)))
    record(
        id,
        'console-errors',
        errors.length === 0,
        errors
            .map((item) => item.text)
            .join(' || ')
            .slice(0, 400),
    )
    const blockedApi = context.qa.blocked.filter((item) => item.path.startsWith('/api/'))
    record(id, 'api-only-localhost', blockedApi.length === 0, blockedApi.map((item) => `${item.host}${item.path}`).join(' | '))
    await context.close()
}

const audit = async (page, id, { allowShadow = [SCROLLER_BUTTON] } = {}) => {
    const metrics = await measure(page)
    const shadows = metrics.shadow.filter(
        (line) => !allowShadow.some((selector) => line.includes(selector.replace(/\[data-slot=([^\]]+)\]/, '[slot=$1]'))),
    )
    record(id, 'doc-overflow-x', metrics.docOverflow <= 0, `+${metrics.docOverflow}px`)
    record(id, 'panel-overflow-x', metrics.panelOverflow.length === 0, metrics.panelOverflow.join(' | '))
    record(id, 'radius>2', metrics.radius.length === 0, metrics.radius.join(' | ').slice(0, 400))
    if (metrics.overlayRadius.length) record(id, 'radius>2-in-overlay', false, metrics.overlayRadius.join(' | ').slice(0, 400))
    record(id, 'weight>=700', metrics.weight.length === 0, metrics.weight.join(' | ').slice(0, 300))
    record(id, 'shadow-outside-overlay', shadows.length === 0, shadows.join(' | ').slice(0, 400))
    record(id, 'double-border', metrics.doubleBorders.length === 0, metrics.doubleBorders.join(' | ').slice(0, 500))
    if (metrics.rowHeights.length) record(id, 'row-control-heights', null, metrics.rowHeights.join(' | ').slice(0, 300))
    if (metrics.textClipped.length) record(id, 'short-text-truncated', null, metrics.textClipped.join(' | ').slice(0, 300))
    if (metrics.header) {
        const expected = expectedHeaderHeight(page.viewportSize().width)
        record(
            id,
            'header-height',
            Math.abs(metrics.header.height - expected) <= 0.5,
            `h=${metrics.header.height} inner=${metrics.header.innerHeight} expected=${expected}`,
        )
    }
    return metrics
}

const overlayAudit = async (page, id, selector) => {
    const info = await page.evaluate((target) => {
        const root = document.querySelector(target)
        if (!root) return null
        const bad = { radius: [], shadow: [], blur: [], weight: [] }
        for (const element of [root, ...root.querySelectorAll('*')]) {
            const style = getComputedStyle(element)
            const radius = Math.max(
                ...[style.borderTopLeftRadius, style.borderTopRightRadius, style.borderBottomLeftRadius, style.borderBottomRightRadius].map(
                    parseFloat,
                ),
            )
            const isThumb = element.getAttribute('data-slot')?.includes('thumb')
            if (radius > 2 && !isThumb) bad.radius.push(`${element.tagName.toLowerCase()}[${element.getAttribute('data-slot') ?? ''}] r=${radius}`)
            if (Number(style.fontWeight) >= 700 && (element.textContent ?? '').trim()) bad.weight.push(element.tagName.toLowerCase())
        }
        for (const element of document.querySelectorAll('[data-slot$=overlay]')) {
            const style = getComputedStyle(element)
            if (style.backdropFilter && style.backdropFilter !== 'none') bad.blur.push(`${element.getAttribute('data-slot')} ${style.backdropFilter}`)
        }
        const rect = root.getBoundingClientRect()
        return {
            ...bad,
            rect: { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom },
            vw: document.documentElement.clientWidth,
            vh: window.innerHeight,
        }
    }, selector)
    if (!info) {
        record(id, 'overlay-present', false, selector)
        return null
    }
    record(id, 'overlay-radius<=2', info.radius.length === 0, info.radius.join(' | '))
    record(id, 'overlay-no-backdrop-blur', info.blur.length === 0, info.blur.join(' | '))
    record(id, 'overlay-weight<700', info.weight.length === 0, info.weight.join(' | '))
    record(
        id,
        'overlay-in-viewport',
        info.rect.left >= 0 && info.rect.right <= info.vw + 0.5 && info.rect.top >= 0 && info.rect.bottom <= info.vh + 0.5,
        JSON.stringify(info.rect),
    )
    return info
}

const mockLog = async (scope, path, method) => {
    const response = await fetch(`${MOCK}/__mock/requests?scope=${scope}&path=${encodeURIComponent(path)}${method ? `&method=${method}` : ''}`)
    const json = await response.json()
    return Array.isArray(json) ? json : (json.requests ?? json.items ?? [])
}

const openAi = async (page) => {
    await page.getByRole('button', { name: 'AI 어시스턴트' }).first().click()
    await page.waitForSelector(AI_ASIDE, { state: 'visible', timeout: 20000 })
    await page.waitForTimeout(700)
}

const waitInputEnabled = async (page) => {
    await page.waitForSelector(AI_INPUT, { state: 'visible', timeout: 20000 })
    await page.waitForFunction((selector) => !document.querySelector(selector)?.disabled, AI_INPUT, { timeout: 20000 }).catch(() => {})
}

const ask = async (page, text = '이 폴더의 최근 메일을 표로 요약해 줘') => {
    await waitInputEnabled(page)
    await page.locator(AI_INPUT).fill(text)
    await page.locator(AI_INPUT).press('Enter')
}

const aiGeometry = (page) =>
    page.evaluate((asideSelector) => {
        const aside = [...document.querySelectorAll(asideSelector)].find((element) => element.getBoundingClientRect().width > 0)
        if (!aside) return null
        const rect = aside.getBoundingClientRect()
        const head = aside.firstElementChild
        const title = head.querySelector('h2')
        const modelBar = [...aside.children].find((element) => element.querySelector('[role=combobox]'))
        const combobox = modelBar?.querySelector('[role=combobox]')
        const provider = modelBar?.querySelector('[aria-label^="AI 제공자"]')
        const cells = modelBar ? [...modelBar.children].map((element) => element.getBoundingClientRect()) : []
        const headCells = [...head.querySelectorAll('button')].map((element) => element.getBoundingClientRect())
        const main = document.querySelector('main')?.getBoundingClientRect().width ?? 1
        return {
            width: rect.width,
            ratio: rect.width / main,
            headHeight: head.getBoundingClientRect().height,
            titleWidth: title?.getBoundingClientRect().width ?? 0,
            titleClipped: title ? title.scrollWidth > title.clientWidth + 1 : null,
            modelBarHeight: modelBar?.getBoundingClientRect().height ?? null,
            modelBarSingleRow: cells.every((cell) => Math.abs(cell.top - cells[0].top) < 0.5 && Math.abs(cell.height - cells[0].height) < 0.5),
            headSingleRow: headCells.every((cell) => Math.abs(cell.top - headCells[0].top) < 0.5),
            comboboxWidth: combobox?.getBoundingClientRect().width ?? 0,
            comboboxText: (combobox?.textContent ?? '').trim(),
            comboboxClipped: combobox ? [...combobox.querySelectorAll('span')].some((span) => span.scrollWidth > span.clientWidth + 1) : null,
            providerWidth: provider?.getBoundingClientRect().width ?? 0,
        }
    }, AI_ASIDE)

const tableInfo = (page) =>
    page.evaluate(() => {
        const wrapper = document.querySelector('[data-slot=markdown-table]')
        if (!wrapper) return null
        const table = wrapper.querySelector('table')
        const wrapperRect = wrapper.getBoundingClientRect()
        const tableRect = table.getBoundingClientRect()
        const tableStyle = getComputedStyle(table)
        const wrapperStyle = getComputedStyle(wrapper)
        const firstRow = table.querySelector('tr')?.getBoundingClientRect()
        const lastRow = [...table.querySelectorAll('tr')].at(-1)?.getBoundingClientRect()
        return {
            gapTop: firstRow ? firstRow.top - wrapperRect.top - parseFloat(wrapperStyle.borderTopWidth) : null,
            gapBottom: lastRow ? wrapperRect.bottom - parseFloat(wrapperStyle.borderBottomWidth) - lastRow.bottom : null,
            tableMargin: `${tableStyle.marginTop}/${tableStyle.marginBottom}`,
            tableBorder: tableStyle.borderTopWidth,
            wrapperBorder: wrapperStyle.borderTopWidth,
            wrapperRadius: wrapperStyle.borderTopLeftRadius,
            scrollable: wrapper.scrollWidth > wrapper.clientWidth + 1,
            wrapperWidth: wrapperRect.width,
            tableWidth: tableRect.width,
        }
    })

const CHECKS = {
    aiPanel: async () => {
        for (const width of [1024, 1280, 1920])
            for (const theme of THEMES) {
                const id = `ai-panel-${width}-${theme}`
                const ctx = await openPage({ width, theme })
                await ctx.page.goto(`${BASE}${MAIL_PATH}`, { waitUntil: 'domcontentloaded' })
                await waitForApp(ctx.page, { ready: 'main [data-index="0"]' })
                await openAi(ctx.page)
                await waitInputEnabled(ctx.page)
                const geo = await aiGeometry(ctx.page)
                record(
                    id,
                    'ai-panel-opens-at-default-30%',
                    geo && Math.abs(geo.ratio - 0.3) < 0.02,
                    `width=${geo?.width.toFixed(0)} ratio=${geo?.ratio.toFixed(3)} (owner: app/[locale]/mail/page.tsx)`,
                )
                record(
                    id,
                    'ai-head-40px-one-row',
                    geo && geo.headHeight === 40 && geo.headSingleRow,
                    `head=${geo?.headHeight} singleRow=${geo?.headSingleRow} titleW=${geo?.titleWidth.toFixed(0)}`,
                )
                record(
                    id,
                    'ai-model-bar-36px-one-row',
                    geo && geo.modelBarHeight === 36 && geo.modelBarSingleRow,
                    `bar=${geo?.modelBarHeight} singleRow=${geo?.modelBarSingleRow}`,
                )
                record(
                    id,
                    'ai-model-combobox-readable',
                    geo && geo.comboboxWidth >= 80 && !geo.comboboxClipped,
                    `combobox=${geo?.comboboxWidth.toFixed(0)} "${geo?.comboboxText}" clipped=${geo?.comboboxClipped} provider=${geo?.providerWidth.toFixed(0)}`,
                )
                await audit(ctx.page, id)
                await shot(ctx.page, `ai-panel-${width}-${theme}`)
                const handle = ctx.page.locator('[data-separator][id="ai-handle"], [id="ai-handle"]').first()
                const box = await handle.boundingBox().catch(() => null)
                if (box && width === 1024) {
                    const mainBox = await ctx.page.locator('main').boundingBox()
                    const targets = [
                        ['30pct', mainBox.x + mainBox.width * 0.7],
                        ['22pct', mainBox.x + mainBox.width * 0.78],
                    ]
                    for (const [label, x] of targets) {
                        await ctx.page.mouse.move(box.x + box.width / 2, box.y + 200)
                        await ctx.page.mouse.down()
                        await ctx.page.mouse.move(x, box.y + 200, { steps: 8 })
                        await ctx.page.mouse.up()
                        await ctx.page.waitForTimeout(300)
                        const resized = await aiGeometry(ctx.page)
                        const subId = `${id}-drag-${label}`
                        record(
                            subId,
                            'ai-head-one-row',
                            resized?.headSingleRow && resized.headHeight === 40,
                            `w=${resized?.width.toFixed(0)} titleW=${resized?.titleWidth.toFixed(0)} clipped=${resized?.titleClipped}`,
                        )
                        record(
                            subId,
                            'ai-model-bar-one-row',
                            resized?.modelBarSingleRow && resized.modelBarHeight === 36,
                            `bar=${resized?.modelBarHeight}`,
                        )
                        record(
                            subId,
                            'ai-model-combobox-readable',
                            resized && resized.comboboxWidth >= 80,
                            `combobox=${resized?.comboboxWidth.toFixed(0)} "${resized?.comboboxText}" provider=${resized?.providerWidth.toFixed(0)}`,
                        )
                        if (theme === 'dark')
                            await shot(ctx.page, `ai-panel-1024-drag-${label}`, {
                                clip: { x: 1024 - resized.width - 2, y: 0, width: resized.width + 2, height: 260 },
                            })
                    }
                }
                await finish(ctx, id)
            }
    },
    aiEmpty: async () => {
        for (const width of WIDTHS)
            for (const theme of THEMES) {
                const id = `ai-empty-${width}-${theme}`
                const ctx = await openPage({ width, theme })
                await ctx.page.goto(`${BASE}${MAIL_PATH}`, { waitUntil: 'domcontentloaded' })
                await waitForApp(ctx.page, { ready: 'main [data-index="0"]' })
                await openAi(ctx.page)
                await waitInputEnabled(ctx.page)
                await ctx.page.waitForTimeout(600)
                const info = await ctx.page.evaluate((asideSelector) => {
                    const aside = [...document.querySelectorAll(asideSelector)].find((element) => element.getBoundingClientRect().width > 0)
                    const suggestions = [...aside.querySelectorAll('ul.border-t > li > button')].map(
                        (element) => element.getBoundingClientRect().height,
                    )
                    const chip = aside.querySelector('form [data-slot=badge]')
                    const textarea = aside.querySelector('textarea')
                    return { suggestions, chip: chip?.textContent?.trim() ?? null, textareaHeight: textarea?.getBoundingClientRect().height ?? 0 }
                }, AI_ASIDE)
                record(
                    id,
                    'suggestions-4-rows-36px',
                    info.suggestions.length === 4 && info.suggestions.every((height) => height === 36),
                    info.suggestions.join(','),
                )
                record(id, 'context-chip-translated-folder', info.chip !== null && !/INBOX/.test(info.chip), `chip="${info.chip}"`)
                record(id, 'textarea-min-64', info.textareaHeight >= 64, `h=${info.textareaHeight}`)
                await audit(ctx.page, id)
                await shot(ctx.page, `ai-empty-${width}-${theme}`)
                await finish(ctx, id)
            }
    },
    aiChat: async () => {
        for (const width of WIDTHS)
            for (const theme of THEMES) {
                const id = `ai-chat-${width}-${theme}`
                const ctx = await openPage({ width, theme })
                await ctx.page.goto(`${BASE}${MAIL_PATH}`, { waitUntil: 'domcontentloaded' })
                await waitForApp(ctx.page, { ready: 'main [data-index="0"]' })
                await openAi(ctx.page)
                await ask(ctx.page)
                await ctx.page.getByText('인용 블록도 확인합니다').first().waitFor({ timeout: 20000 })
                await ctx.page.waitForTimeout(900)
                const table = await tableInfo(ctx.page)
                record(id, 'md-table-no-inner-margin-band', table && table.gapTop <= 0.5 && table.gapBottom <= 0.5, JSON.stringify(table))
                record(
                    id,
                    'md-table-single-border',
                    table && table.tableBorder === '0px' && table.wrapperBorder === '1px' && table.wrapperRadius === '0px',
                    `table=${table?.tableBorder} wrapper=${table?.wrapperBorder} r=${table?.wrapperRadius}`,
                )
                const bubbles = await ctx.page.evaluate(() =>
                    [...document.querySelectorAll('[data-slot=bubble], [data-slot^=bubble]')].map((element) => {
                        const style = getComputedStyle(element)
                        return { radius: style.borderTopLeftRadius, shadow: style.boxShadow, width: element.getBoundingClientRect().width }
                    }),
                )
                record(
                    id,
                    'bubbles-radius-2-no-shadow',
                    bubbles.length >= 2 &&
                        bubbles.every(
                            (item) =>
                                parseFloat(item.radius) <= 2 &&
                                (item.shadow === 'none' ||
                                    item.shadow
                                        .split(/,(?![^(]*\))/)
                                        .every((part) => / 0px 0px 0px 0px$/.test(part.trim()) || /rgba\(0, 0, 0, 0\)/.test(part))),
                        ),
                    JSON.stringify(bubbles).slice(0, 200),
                )
                const code = await ctx.page.evaluate(() => {
                    const block = document.querySelector('[data-slot=code-block]')
                    if (!block) return null
                    const style = getComputedStyle(block)
                    const pre = block.querySelector('pre')
                    return {
                        radius: style.borderTopLeftRadius,
                        border: style.borderTopWidth,
                        preRadius: pre ? getComputedStyle(pre).borderTopLeftRadius : null,
                        scroll: pre ? pre.scrollWidth > pre.clientWidth : null,
                    }
                })
                record(
                    id,
                    'code-block-square',
                    code && code.radius === '0px' && (code.preRadius === null || parseFloat(code.preRadius) === 0),
                    JSON.stringify(code),
                )
                const actions = await ctx.page.evaluate(() =>
                    [...document.querySelectorAll('[data-slot=ai-message-scroller] button[aria-label]')].map((element) => element.getAttribute('aria-label')),
                )
                record(id, 'answer-actions-copy-regenerate', actions.includes('복사') && actions.includes('다시 생성'), actions.join(','))
                await audit(ctx.page, id)
                await shot(ctx.page, `ai-chat-${width}-${theme}`)
                await finish(ctx, id)
            }
    },
    aiStreaming: async () => {
        for (const [width, theme] of [
            [1280, 'dark'],
            [380, 'light'],
        ]) {
            for (const reducedMotion of ['no-preference', 'reduce']) {
                const id = `ai-stream-${width}-${theme}-${reducedMotion}`
                const ctx = await openPage({ width, theme, reducedMotion, slowStream: { chunkMs: 260, reply: LONG_REPLY } })
                const { page } = ctx
                await page.goto(`${BASE}${MAIL_PATH}`, { waitUntil: 'domcontentloaded' })
                await waitForApp(page, { ready: 'main [data-index="0"]' })
                await openAi(page)
                await ask(page, '긴 답변을 보여줘')
                await page.getByRole('button', { name: '중지' }).waitFor({ timeout: 10000 })
                await page.waitForTimeout(1600)
                await page
                    .waitForFunction(
                        () => {
                            const viewport = [...document.querySelectorAll('[data-slot=ai-message-scroller] > [role=log]')].find(
                                (element) => element.getBoundingClientRect().width > 0,
                            )
                            return viewport && viewport.scrollHeight > viewport.clientHeight + 200
                        },
                        null,
                        { timeout: 15000 },
                    )
                    .catch(() => {})
                const following = await page.evaluate(async () => {
                    const viewport = [...document.querySelectorAll('[data-slot=ai-message-scroller] > [role=log]')].find(
                        (element) => element.getBoundingClientRect().width > 0,
                    )
                    const gaps = []
                    for (let index = 0; index < 20; index += 1) {
                        gaps.push(Math.round(viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight))
                        await new Promise((resolve) => setTimeout(resolve, 50))
                    }
                    return {
                        maxGap: Math.max(...gaps),
                        gaps: gaps.join(','),
                        scrollHeight: viewport.scrollHeight,
                        clientHeight: viewport.clientHeight,
                    }
                })
                record(
                    id,
                    'streaming-follows-bottom',
                    following.scrollHeight > following.clientHeight &&
                        following.maxGap <= 40 &&
                        following.gaps.split(',').filter((gap) => gap === '0').length >= 10,
                    JSON.stringify(following),
                )
                record(id, 'stop-button-while-streaming', await page.getByRole('button', { name: '중지' }).isVisible(), '')
                if (reducedMotion === 'no-preference') await shot(page, `ai-stream-${width}-${theme}-streaming`)
                const viewportBox = await page.locator('[data-slot=ai-message-scroller] > [role=log]').filter({ visible: true }).first().boundingBox()
                await page.mouse.move(viewportBox.x + viewportBox.width / 2, viewportBox.y + viewportBox.height / 2)
                await page.mouse.wheel(0, -900)
                await page.waitForTimeout(500)
                const afterUp = await page.evaluate((selector) => {
                    const viewport = [...document.querySelectorAll('[data-slot=ai-message-scroller] > [role=log]')].find(
                        (element) => element.getBoundingClientRect().width > 0,
                    )
                    const button = [...document.querySelectorAll(selector)].find((element) => element.getBoundingClientRect().width > 0)
                    const style = button ? getComputedStyle(button) : null
                    const rect = button?.getBoundingClientRect()
                    const viewportRect = viewport.getBoundingClientRect()
                    return {
                        gap: viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight,
                        active: button?.getAttribute('data-active'),
                        opacity: style?.opacity,
                        radius: style?.borderTopLeftRadius,
                        shadow: style?.boxShadow.slice(0, 40),
                        insetEnd: rect ? viewportRect.right - rect.right : null,
                        insetBottom: rect ? viewportRect.bottom - rect.bottom : null,
                        size: rect ? `${rect.width}x${rect.height}` : null,
                    }
                }, SCROLLER_BUTTON)
                record(id, 'scroll-up-stops-following', afterUp.gap > 100, `gap=${afterUp.gap}`)
                record(id, 'scroll-to-end-button-visible', afterUp.active === 'true' && afterUp.opacity === '1', JSON.stringify(afterUp))
                record(
                    id,
                    'scroll-to-end-button-shape',
                    afterUp.radius === '2px' && Math.abs(afterUp.insetEnd - 12) <= 1 && Math.abs(afterUp.insetBottom - 12) <= 1,
                    JSON.stringify(afterUp),
                )
                if (reducedMotion === 'no-preference') await shot(page, `ai-stream-${width}-${theme}-scrolled-up`)
                await page.locator(SCROLLER_BUTTON).filter({ visible: true }).first().click()
                const sampled = await page.evaluate(async () => {
                    const viewport = [...document.querySelectorAll('[data-slot=ai-message-scroller] > [role=log]')].find(
                        (element) => element.getBoundingClientRect().width > 0,
                    )
                    const samples = []
                    for (let index = 0; index < 6; index += 1) {
                        samples.push(Math.round(viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight))
                        await new Promise((resolve) => requestAnimationFrame(resolve))
                    }
                    await new Promise((resolve) => setTimeout(resolve, 900))
                    samples.push(Math.round(viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight))
                    return samples
                })
                record(id, 'scroll-to-end-click-returns-to-bottom', sampled.at(-1) <= 22, sampled.join(','))
                if (reducedMotion === 'reduce')
                    record(id, 'reduced-motion-jumps-instantly', sampled[1] <= 4, `gap after 1 frame=${sampled[1]} samples=${sampled.join(',')}`)
                const stopButton = page.getByRole('button', { name: '중지' }).filter({ visible: true })
                if (!(await stopButton.isVisible().catch(() => false))) {
                    record(id, 'stop-ends-stream-and-drops-pair', null, 'stream already finished before stop')
                    await finish(ctx, id)
                    continue
                }
                await stopButton.click()
                await page.waitForTimeout(400)
                const stopped = await page.evaluate((selector) => {
                    const textarea = [...document.querySelectorAll(selector)].find((element) => element.getBoundingClientRect().width > 0)
                    return {
                        disabled: textarea?.disabled,
                        bubbles: document.querySelectorAll('[data-slot=bubble]').length,
                        empty: !!document.querySelector('aside :is([data-slot=empty], [data-slot=empty-state])'),
                    }
                }, AI_INPUT)
                const sendVisible = await page.getByRole('button', { name: '보내기' }).filter({ visible: true }).isVisible()
                record(
                    id,
                    'stop-ends-stream-and-drops-pair',
                    stopped.bubbles === 0 && stopped.empty && sendVisible && stopped.disabled === false,
                    JSON.stringify({ ...stopped, sendVisible }),
                )
                await finish(ctx, id)
            }
        }
    },
    aiMarkdownLink: async () => {
        for (const [width, theme] of [
            [1280, 'dark'],
            [380, 'light'],
        ]) {
            const id = `ai-link-${width}-${theme}`
            const ctx = await openPage({ width, theme, slowStream: { chunkMs: 2, reply: LONG_REPLY } })
            const { page } = ctx
            await page.goto(`${BASE}${MAIL_PATH}`, { waitUntil: 'domcontentloaded' })
            await waitForApp(page, { ready: 'main [data-index="0"]' })
            await openAi(page)
            await ask(page, '링크가 있는 답변')
            await page.getByText('디자인 문서').first().waitFor({ timeout: 15000 })
            await page.waitForTimeout(600)
            await page.getByText('디자인 문서').first().click()
            await page.waitForSelector('[role=alertdialog]', { timeout: 5000 }).catch(() => {})
            await page.waitForTimeout(350)
            await overlayAudit(page, id, '[role=alertdialog]')
            const dialogText = await page
                .locator('[role=alertdialog]')
                .textContent()
                .catch(() => '')
            record(id, 'link-confirm-shows-url', dialogText.includes('example.com/docs/sharpening'), dialogText.slice(0, 120))
            await shot(page, `ai-link-confirm-${width}-${theme}`)
            await page.getByRole('button', { name: '취소' }).click()
            await page.waitForTimeout(300)
            record(id, 'link-confirm-cancel-closes', (await page.locator('[role=alertdialog]').count()) === 0, '')
            await finish(ctx, id)
        }
    },
    aiInput: async () => {
        for (const [width, theme] of [
            [1280, 'light'],
            [380, 'dark'],
        ]) {
            const id = `ai-input-${width}-${theme}`
            const ctx = await openPage({ width, theme })
            const { page } = ctx
            await page.goto(`${BASE}${MAIL_PATH}`, { waitUntil: 'domcontentloaded' })
            await waitForApp(page, { ready: 'main [data-index="0"]' })
            await openAi(page)
            await waitInputEnabled(page)
            const textarea = page.locator(AI_INPUT).filter({ visible: true })
            const before = (await textarea.boundingBox()).height
            await textarea.click()
            for (let line = 0; line < 9; line += 1) {
                await page.keyboard.type(`${line + 1}번째 줄`)
                await page.keyboard.press('Shift+Enter')
            }
            await page.waitForTimeout(200)
            const after = await textarea.evaluate((element) => ({
                height: element.getBoundingClientRect().height,
                value: element.value.split('\n').length,
                scroll: element.scrollHeight > element.clientHeight,
            }))
            record(
                id,
                'textarea-grows-to-max-128',
                before >= 64 && after.height === 128 && after.scroll,
                `before=${before} after=${JSON.stringify(after)}`,
            )
            record(id, 'shift-enter-newline-not-send', after.value >= 9, `lines=${after.value}`)
            const sendBox = await page.getByRole('button', { name: '보내기' }).filter({ visible: true }).boundingBox()
            const formBox = await page.locator(`${AI_ASIDE} form`).filter({ visible: true }).boundingBox()
            record(
                id,
                'send-button-below-textarea-end',
                sendBox.y >= (await textarea.boundingBox()).y + after.height &&
                    Math.abs(formBox.x + formBox.width - 12 - (sendBox.x + sendBox.width)) <= 1,
                JSON.stringify({ sendBox, formBox }),
            )
            await audit(page, id)
            await shot(page, `ai-input-${width}-${theme}`)
            await finish(ctx, id)
        }
    },
    aiContext: async () => {
        const readContext = async (path, body, reducedMotion) => {
            const ctx = await openPage({ width: 1440, reducedMotion })
            const { page, context } = ctx
            if (body) {
                await page.route(/\/api\/mail\/messages\/1005(\?|$)/, async (route) => {
                    const response = await route.fetch()
                    const json = await response.json()
                    return route.fulfill({ response, json: { ...json, data: { ...json.data, ...body } } })
                })
            }
            await page.goto(`${BASE}${MAIL_PATH}${path}`, { waitUntil: 'domcontentloaded' })
            await waitForApp(page, { ready: 'main [data-index="0"]' })
            await openAi(page)
            await ask(page, '요약')
            await page.waitForTimeout(1500)
            const [request] = await mockLog(context.qa.scope, '/messages/stream', 'POST')
            const leftFrames = await page.locator('body > div > iframe').count()
            await finish(ctx, `ai-context${path || '-folder'}`, { allowConsole: [/Content Security Policy/] })
            return { context: request?.body?.context ?? '', leftFrames, blockedHosts: context.qa.blocked.map((item) => item.host) }
        }
        const fill = (samples, prefix) =>
            Object.entries(samples)
                .map(([name, markup]) => markup.replaceAll('#', `${prefix}-${name}-END`))
                .join('')

        for (const [path, reducedMotion] of [
            ['', 'no-preference'],
            ['', 'reduce'],
            ['&messageId=1003', 'no-preference'],
            ['&messageId=1003', 'reduce'],
        ]) {
            const id = `ai-context${path || '-folder'}-${reducedMotion}`
            const { context, leftFrames } = await readContext(path, undefined, reducedMotion)
            record(
                id,
                'context-has-visible-body',
                context.includes('사이드바 순서 편집') && context.includes('김민지 드림'),
                `length=${context.length}`,
            )
            record(
                id,
                'context-drops-hidden-script-noscript',
                !/HIDDEN-(TEXT|SCRIPT|NOSCRIPT)/.test(context),
                (context.match(/HIDDEN-\w+/g) ?? []).join(','),
            )
            record(id, 'context-leaves-no-frame', leftFrames === 0, `frames=${leftFrames}`)
        }

        const tracked = await readContext('', { bodyHtml: TRACKED_BODY, bodyText: null })
        record('ai-context-tracked', 'context-has-body', tracked.context.includes('TRACKED-BODY'))
        record(
            'ai-context-tracked',
            'unopened-mail-requests-nothing',
            !tracked.blockedHosts.some((host) => host.includes('tracker.example')),
            [...new Set(tracked.blockedHosts)].join(','),
        )

        const path = '&messageId=1005'
        const samples = await readContext(path, {
            bodyHtml: `<p>x</p>${fill(HIDDEN_SAMPLES, 'HIDDEN')}${fill(VISIBLE_SAMPLES, 'VISIBLE')}`,
            bodyText: null,
        })
        for (const name of Object.keys(HIDDEN_SAMPLES))
            record('ai-context-hidden', name, samples.context.includes('VISIBLE-') && !samples.context.includes(`HIDDEN-${name}-END`))
        for (const name of Object.keys(VISIBLE_SAMPLES)) record('ai-context-visible', name, samples.context.includes(`VISIBLE-${name}-END`))

        const manyRules = await readContext(path, { bodyHtml: MANY_RULES_BODY, bodyText: null })
        record('ai-context-many-rules', 'context-has-first-row', manyRules.context.includes('row 0'), `length=${manyRules.context.length}`)

        const kinetic = await readContext(path, { bodyHtml: KINETIC_BODY, bodyText: null })
        record('ai-context-kinetic', 'context-has-last-panel', kinetic.context.includes(`panel ${TAB_COUNT - 1}`), `length=${kinetic.context.length}`)

        for (const [name, bodyHtml] of Object.entries(HEAVY_BODIES)) {
            const heavy = await readContext('', { bodyHtml, bodyText: null })
            record('ai-context-heavy', name, heavy.context.includes('김민지 드림'), `length=${heavy.context.length}`)
        }

        const imageOnly = await readContext(path, { bodyHtml: IMAGE_ONLY_BODY, bodyText: 'coupon YEAR50' })
        record(
            'ai-context-image-only',
            'context-marks-plain-text-part',
            imageOnly.context.includes('not shown on screen.]\ncoupon YEAR50'),
            imageOnly.context.slice(imageOnly.context.indexOf('Body:'), imageOnly.context.indexOf('Body:') + 160),
        )
    },
    aiHistory: async () => {
        for (const [width, theme] of [
            [1280, 'dark'],
            [380, 'light'],
        ]) {
            const id = `ai-history-${width}-${theme}`
            const ctx = await openPage({ width, theme })
            const { page, context } = ctx
            await page.goto(`${BASE}${MAIL_PATH}`, { waitUntil: 'domcontentloaded' })
            await waitForApp(page, { ready: 'main [data-index="0"]' })
            await openAi(page)
            await page.getByRole('button', { name: '대화 기록' }).filter({ visible: true }).click()
            await page.waitForSelector(`${AI_ASIDE} ul li`, { timeout: 10000 })
            await page.waitForTimeout(400)
            const rows = await page.evaluate((asideSelector) => {
                const aside = [...document.querySelectorAll(asideSelector)].find((element) => element.getBoundingClientRect().width > 0)
                return {
                    title: aside.querySelector('h2')?.textContent,
                    pressed:
                        aside.querySelector('[aria-label="대화 기록"]')?.getAttribute('aria-pressed') ??
                        aside.querySelector('[aria-label="대화 기록"]')?.getAttribute('data-state'),
                    rows: [...aside.querySelectorAll('ul li')].map((element) => element.getBoundingClientRect().height),
                    clipped: [...aside.querySelectorAll('ul li span.truncate')].filter((element) => element.scrollWidth > element.clientWidth + 1)
                        .length,
                }
            }, AI_ASIDE)
            record(
                id,
                'history-rows-48px',
                rows.rows.length >= 3 && rows.rows.every((height) => height === 48),
                `${rows.rows.join(',')} title=${rows.title} pressed=${rows.pressed}`,
            )
            await audit(page, id)
            await shot(page, `ai-history-${width}-${theme}`)
            await page.getByRole('button', { name: '더 보기' }).filter({ visible: true }).first().click()
            await page.waitForSelector('[role=menu]')
            await page.waitForTimeout(250)
            await overlayAudit(page, `${id}-menu`, '[role=menu]')
            if (width === 1280) await shot(page, `ai-history-menu-${width}-${theme}`)
            await page.getByRole('menuitem', { name: '이름 변경' }).click()
            const input = page.locator(`${AI_ASIDE} input[aria-label="이름 변경"]`).filter({ visible: true })
            await input.waitFor({ timeout: 5000 })
            const inputBox = await input.boundingBox()
            record(id, 'rename-input-h28-in-row', inputBox.height === 28, `h=${inputBox.height}`)
            if (width === 1280) await shot(page, `ai-history-rename-${width}-${theme}`)
            await input.fill('QA 이름 변경 확인')
            await input.press('Enter')
            await page.waitForTimeout(700)
            const patches = await mockLog(context.qa.scope, '/api/ai/sessions/sess-1', 'PATCH')
            const sessionPatches = patches.length
                ? patches
                : (await mockLog(context.qa.scope, '/api/ai/sessions')).filter((item) => item.method === 'PATCH')
            record(
                id,
                'rename-sends-patch',
                sessionPatches.some((item) => JSON.stringify(item.body ?? '').includes('QA 이름 변경 확인')),
                JSON.stringify(sessionPatches.map((item) => ({ path: item.path, body: item.body }))).slice(0, 200),
            )
            await page.getByRole('button', { name: '더 보기' }).filter({ visible: true }).first().click()
            await page.getByRole('menuitem', { name: '삭제' }).click()
            await page.waitForSelector('[role=alertdialog]')
            await page.waitForTimeout(300)
            await overlayAudit(page, `${id}-delete`, '[role=alertdialog]')
            if (width === 380) await shot(page, `ai-history-delete-${width}-${theme}`)
            await page.locator('[role=alertdialog]').getByRole('button', { name: '삭제' }).click()
            await page.waitForTimeout(700)
            const deletes = (await mockLog(context.qa.scope, '/api/ai/sessions')).filter((item) => item.method === 'DELETE')
            record(id, 'delete-confirm-sends-delete', deletes.length === 1, deletes.map((item) => item.path).join(','))
            await finish(ctx, id)
        }
    },
    aiStates: async () => {
        const cases = [
            ['providers-loading', { mock_delay: '60000', mock_delay_on: 'ai-providers' }, '[role=status]'],
            ['providers-error', { mock_fail: 'ai-providers' }, '[role=alert]'],
            ['no-provider', { mock_empty: 'ai-providers' }, ':is([data-slot=empty], [data-slot=empty-state])'],
            ['models-loading', { mock_delay: '60000', mock_delay_on: 'ai-models' }, '[role=status]'],
            ['models-error', { mock_fail: 'ai-models' }, '[role=alert]'],
            ['no-model', { mock_empty: 'ai-models' }, ':is([data-slot=empty], [data-slot=empty-state])'],
            ['sessions-loading', { mock_delay: '60000', mock_delay_on: 'ai-sessions' }, '[role=status]', 'history'],
            ['sessions-error', { mock_fail: 'ai-sessions' }, '[role=alert]', 'history'],
            ['sessions-empty', { mock_empty: 'ai-sessions' }, ':is([data-slot=empty], [data-slot=empty-state])', 'history'],
            ['stream-error', { mock_fail: 'ai-stream' }, '[role=alert]', 'ask'],
            ['stream-mid-error', { mock_fail: 'ai-stream-mid' }, '[role=alert]', 'ask'],
        ]
        for (const [name, cookies, expected, action] of cases)
            for (const theme of THEMES) {
                const width = theme === 'dark' ? 1280 : 380
                const id = `ai-state-${name}-${width}-${theme}`
                const ctx = await openPage({ width, theme, cookies })
                const { page } = ctx
                await page.goto(`${BASE}${MAIL_PATH}`, { waitUntil: 'domcontentloaded' })
                await waitForApp(page, { ready: 'main [data-index="0"]', networkTimeout: 2500 })
                const toggle = page.getByRole('button', { name: 'AI 어시스턴트' }).first()
                const hasToggle = await toggle.isVisible().catch(() => false)
                if (!hasToggle) {
                    record(id, 'ai-toggle-visible', null, 'header AI toggle hidden in this state')
                    await finish(ctx, id, { allowConsole: [/500/] })
                    continue
                }
                await toggle.click()
                await page.waitForSelector(AI_ASIDE, { state: 'visible', timeout: 20000 })
                await page.waitForTimeout(name.endsWith('error') && !name.startsWith('stream') ? 1800 : 700)
                if (action === 'history') {
                    await page.getByRole('button', { name: '대화 기록' }).filter({ visible: true }).click()
                    await page.waitForTimeout(name === 'sessions-error' ? 2500 : 800)
                }
                if (action === 'ask') {
                    await ask(page, '오류 확인')
                    await page.waitForTimeout(1500)
                }
                const found = await page
                    .locator(`${AI_ASIDE} ${expected}`)
                    .filter({ visible: true })
                    .first()
                    .waitFor({ timeout: 8000 })
                    .then(() => true)
                    .catch(() => false)
                record(id, `state-shows-${expected}`, found, '')
                const hasRetry = await page
                    .locator(`${AI_ASIDE} button`)
                    .filter({ hasText: /다시 시도|모델 갱신/ })
                    .filter({ visible: true })
                    .count()
                if (expected === '[role=alert]' || name === 'no-model') record(id, 'state-has-retry', hasRetry > 0, `retry buttons=${hasRetry}`)
                await audit(page, id)
                await shot(page, `ai-state-${name}-${width}-${theme}`)
                await finish(ctx, id, { allowConsole: [/500/] })
            }
    },
    aiSheet: async () => {
        for (const width of [380, 768])
            for (const theme of THEMES) {
                const id = `ai-sheet-${width}-${theme}`
                const ctx = await openPage({ width, theme })
                const { page } = ctx
                await page.goto(`${BASE}${MAIL_PATH}`, { waitUntil: 'domcontentloaded' })
                await waitForApp(page, { ready: 'main [data-index="0"]' })
                await openAi(page)
                await waitInputEnabled(page)
                const info = await page.evaluate(() => {
                    const sheet = document.querySelector('[data-slot=sheet-content]')
                    const rect = sheet.getBoundingClientRect()
                    const head = sheet.querySelector('aside > div')
                    return {
                        left: rect.left,
                        width: rect.width,
                        vw: document.documentElement.clientWidth,
                        head: head.getBoundingClientRect().height,
                        closeButtons: sheet.querySelectorAll('[aria-label="닫기"]').length,
                    }
                })
                const expectedWidth = width < 640 ? info.vw : 448
                record(
                    id,
                    'sheet-width',
                    Math.abs(info.width - expectedWidth) <= 0.5 && Math.abs(info.left + info.width - info.vw) <= 0.5,
                    JSON.stringify(info),
                )
                record(id, 'sheet-single-close', info.closeButtons === 1, `close=${info.closeButtons}`)
                await overlayAudit(page, id, '[data-slot=sheet-content]')
                await shot(page, `ai-sheet-${width}-${theme}`)
                await page.locator('[data-slot=sheet-content] [aria-label="닫기"]').click()
                await page.waitForTimeout(400)
                record(id, 'sheet-closes', (await page.locator('[data-slot=sheet-content]').count()) === 0, '')
                await finish(ctx, id)
            }
    },
    aiPickers: async () => {
        for (const [width, theme] of [
            [1280, 'dark'],
            [380, 'light'],
        ]) {
            const id = `ai-pickers-${width}-${theme}`
            const ctx = await openPage({ width, theme })
            const { page, context } = ctx
            await page.goto(`${BASE}${MAIL_PATH}`, { waitUntil: 'domcontentloaded' })
            await waitForApp(page, { ready: 'main [data-index="0"]' })
            await openAi(page)
            await waitInputEnabled(page)
            await page.locator(`${AI_ASIDE} [aria-label^="AI 제공자"]`).filter({ visible: true }).click()
            await page.waitForSelector('[role=menu]')
            await page.waitForTimeout(250)
            await overlayAudit(page, `${id}-provider-menu`, '[role=menu]')
            await shot(page, `ai-provider-menu-${width}-${theme}`)
            await page.getByRole('menuitemradio', { name: /Codex/ }).click()
            await page.waitForTimeout(800)
            const providerLabel = await page.locator(`${AI_ASIDE} [aria-label^="AI 제공자"]`).filter({ visible: true }).getAttribute('aria-label')
            const modelCalls = context.qa.apiRequests.filter((item) => item.path.includes('/api/ai/codex/models'))
            record(
                id,
                'provider-switch-loads-models',
                /Codex/.test(providerLabel) && modelCalls.length > 0,
                `${providerLabel} calls=${modelCalls.length}`,
            )
            await page.locator(`${AI_ASIDE} [role=combobox]`).filter({ visible: true }).click()
            await page.waitForTimeout(350)
            const listbox = await page.evaluate(() => {
                const surface = document.querySelector('[data-slot=popover-content], [role=listbox]')
                if (!surface) return null
                const rect = surface.getBoundingClientRect()
                const options = [...document.querySelectorAll('[role=option]')].map((element) => element.getBoundingClientRect().height)
                return { left: rect.left, right: rect.right, vw: document.documentElement.clientWidth, options }
            })
            record(id, 'model-combobox-popup-in-viewport', listbox && listbox.left >= 0 && listbox.right <= listbox.vw + 0.5, JSON.stringify(listbox))
            record(
                id,
                'model-options-28px',
                listbox && listbox.options.length > 0 && listbox.options.every((height) => height === 28),
                listbox?.options.join(','),
            )
            await overlayAudit(page, `${id}-model-popup`, '[data-slot=popover-content], [data-radix-popper-content-wrapper]')
            await shot(page, `ai-model-combobox-${width}-${theme}`)
            await page.keyboard.press('Escape')
            await finish(ctx, id)
        }
    },
    settingsGrid: async () => {
        for (const width of WIDTHS)
            for (const theme of THEMES) {
                const id = `settings-${width}-${theme}`
                const ctx = await openPage({ width, theme })
                const { page } = ctx
                await page.goto(`${BASE}/ko/mail/settings`, { waitUntil: 'domcontentloaded' })
                await waitForApp(page, { ready: 'main ul li' })
                await page.waitForTimeout(500)
                const grid = await page.evaluate(() => {
                    const sections = [...document.querySelectorAll('main > section')].map((element) => {
                        const rect = element.getBoundingClientRect()
                        return { x: Math.round(rect.left), y: Math.round(rect.top), w: Math.round(rect.width), h: Math.round(rect.height) }
                    })
                    const rows = [...document.querySelectorAll('main ul li')].map((row) => {
                        const handle = row.querySelector('button[aria-label$="순서 변경"]')
                        const rowRect = row.getBoundingClientRect()
                        const handleRect = handle?.getBoundingClientRect()
                        const name = row.querySelector('span.truncate')
                        return {
                            row: rowRect.height,
                            handle: handleRect?.height ?? 0,
                            handleTop: handleRect ? handleRect.top - rowRect.top : null,
                            nameClipped: name ? name.scrollWidth > name.clientWidth + 1 : null,
                            name: name?.textContent,
                            avatar: row.querySelector('[data-slot=avatar-fallback]')?.textContent,
                        }
                    })
                    const main = document.querySelector('main').getBoundingClientRect()
                    return { sections, rows, mainBottom: main.bottom, vh: window.innerHeight, scrollH: document.documentElement.scrollHeight }
                })
                const columns = new Set(grid.sections.map((section) => section.x)).size
                const expectedColumns = width >= 1536 ? 3 : width >= 1024 ? 2 : 1
                record(
                    id,
                    'grid-columns',
                    columns === expectedColumns,
                    `columns=${columns} expected=${expectedColumns} ${JSON.stringify(grid.sections)}`,
                )
                record(id, 'grid-fills-viewport-height', grid.mainBottom >= grid.vh - 0.5, `mainBottom=${grid.mainBottom} vh=${grid.vh}`)
                const badHandles = grid.rows.filter((row) => row.row - row.handle > 1.01 || row.handleTop > 0.5)
                record(
                    id,
                    'reorder-handle-fills-row-height',
                    grid.rows.length === 3 && badHandles.length === 0,
                    grid.rows.map((row) => `row=${row.row} handle=${row.handle}@${row.handleTop}`).join(' | '),
                )
                const clippedShortNames = grid.rows.filter((row) => row.nameClipped && (row.name ?? '').length <= 8)
                record(id, 'short-account-name-not-truncated', clippedShortNames.length === 0, clippedShortNames.map((row) => row.name).join(','))
                record(id, 'avatar-initials', null, grid.rows.map((row) => row.avatar).join(','))
                await audit(page, id)
                await shot(page, `settings-${width}-${theme}`, { fullPage: true })
                if (width === 380) {
                    await page.mouse.wheel(0, 600)
                    await page.waitForTimeout(300)
                    const sticky = await page.evaluate(() => ({
                        scrollY: window.scrollY,
                        top: document.querySelector('header[data-sticky-chrome=header]').getBoundingClientRect().top,
                        scrollH: document.documentElement.scrollHeight,
                        vh: window.innerHeight,
                    }))
                    record(
                        id,
                        'document-scrolls-header-sticky',
                        sticky.scrollH <= sticky.vh ? null : sticky.scrollY > 0 && sticky.top === 0,
                        JSON.stringify(sticky),
                    )
                    if (theme === 'dark') await shot(page, `settings-380-dark-scrolled`)
                }
                await finish(ctx, id)
            }
    },
    settingsDialogs: async () => {
        for (const [width, theme] of [
            [1280, 'light'],
            [380, 'dark'],
        ]) {
            const id = `settings-dialogs-${width}-${theme}`
            const ctx = await openPage({ width, theme })
            const { page, context } = ctx
            await page.goto(`${BASE}/ko/mail/settings`, { waitUntil: 'domcontentloaded' })
            await waitForApp(page, { ready: 'main ul li' })
            await page.getByRole('button', { name: '계정 수정' }).first().click()
            await page.waitForSelector('[role=dialog]')
            await page.waitForTimeout(300)
            await overlayAudit(page, `${id}-edit`, '[role=dialog]')
            const fields = await page.evaluate(() =>
                [...document.querySelectorAll('[role=dialog] input:not([type=checkbox])')].map((element) => element.getBoundingClientRect().height),
            )
            record(id, 'edit-inputs-32px', fields.length >= 2 && fields.every((height) => height === 32), fields.join(','))
            await shot(page, `settings-edit-${width}-${theme}`)
            await page.locator('#edit-displayName').fill('개인 Gmail QA')
            await page.locator('[role=dialog]').getByRole('button', { name: '저장' }).click()
            await page.waitForTimeout(800)
            const patches = (await mockLog(context.qa.scope, '/api/mail/accounts/11')).filter(
                (item) => item.method === 'PATCH' || item.method === 'PUT',
            )
            record(
                id,
                'edit-save-sends-request',
                patches.some((item) => JSON.stringify(item.body ?? '').includes('개인 Gmail QA')),
                JSON.stringify(patches.map((item) => item.body)).slice(0, 160),
            )
            const toast = await page.evaluate(() => {
                const element = document.querySelector('[data-sonner-toast]')
                if (!element) return null
                const style = getComputedStyle(element)
                return {
                    text: element.textContent,
                    radius: style.borderTopLeftRadius,
                    shadow: style.boxShadow.slice(0, 50),
                    borderStart: style.borderInlineStartWidth,
                    type: element.getAttribute('data-type'),
                }
            })
            record(id, 'toast-success-shape', toast && parseFloat(toast.radius) <= 2, JSON.stringify(toast))
            await shot(page, `settings-toast-success-${width}-${theme}`)
            await page.waitForTimeout(300)
            await page.getByRole('button', { name: '연결 테스트' }).first().click()
            await page.waitForTimeout(900)
            const testToast = await page.evaluate(() =>
                [...document.querySelectorAll('[data-sonner-toast]')].map((element) => element.textContent).join(' / '),
            )
            record(id, 'test-connection-toast', /연결/.test(testToast), testToast.slice(0, 120))
            await page.getByRole('button', { name: '삭제' }).last().click()
            await page.waitForSelector('[role=alertdialog]')
            await page.waitForTimeout(300)
            await overlayAudit(page, `${id}-delete`, '[role=alertdialog]')
            await shot(page, `settings-delete-${width}-${theme}`)
            await page.locator('[role=alertdialog]').getByRole('button', { name: '삭제' }).click()
            await page.waitForTimeout(900)
            const deletes = (await mockLog(context.qa.scope, '/api/mail/accounts/13')).filter((item) => item.method === 'DELETE')
            record(id, 'delete-confirm-sends-delete', deletes.length === 1, deletes.map((item) => item.path).join(','))
            await page.getByRole('button', { name: 'IMAP 계정 추가' }).click()
            await page.waitForSelector('[role=dialog]')
            await page.waitForTimeout(300)
            await overlayAudit(page, `${id}-imap`, '[role=dialog]')
            const imap = await page.evaluate(() => {
                const dialog = document.querySelector('[role=dialog]')
                const controls = [...dialog.querySelectorAll('input:not([type=checkbox]):not([type=hidden]), select')].map((element) => ({
                    id: element.id,
                    h: element.getBoundingClientRect().height,
                }))
                const portRows = [...dialog.querySelectorAll('input[id*=Port], input[id*=port]')].map(
                    (element) => element.getBoundingClientRect().top,
                )
                return {
                    controls,
                    portRows,
                    scrollable: [...dialog.querySelectorAll('*')].some(
                        (element) => element.scrollHeight > element.clientHeight + 1 && getComputedStyle(element).overflowY === 'auto',
                    ),
                }
            })
            record(
                id,
                'imap-controls-32px',
                imap.controls.length >= 8 && imap.controls.every((item) => item.h === 32),
                imap.controls.map((item) => `${item.id}:${item.h}`).join(','),
            )
            await shot(page, `settings-imap-${width}-${theme}`)
            await page.locator('[role=dialog] #email').fill('not-an-email')
            await page.locator('[role=dialog] #password').fill('app-password')
            await page.locator('[role=dialog] #imapPort').fill('99999')
            await page.locator('[role=dialog]').getByRole('button', { name: '계정 추가' }).click()
            await page.waitForTimeout(400)
            const errors = await page.evaluate(() =>
                [
                    ...document.querySelectorAll(
                        '[role=dialog] [data-slot=field-error], [role=dialog] [role=alert], [role=dialog] [aria-invalid=true]',
                    ),
                ].map((element) => element.textContent?.trim() || element.id),
            )
            record(id, 'imap-validation-errors', errors.length > 0, errors.join(' | ').slice(0, 200))
            await shot(page, `settings-imap-errors-${width}-${theme}`)
            await finish(ctx, id)
        }
    },
    settingsReorder: async () => {
        for (const [width, theme] of [
            [1280, 'dark'],
            [380, 'light'],
        ]) {
            const id = `settings-reorder-${width}-${theme}`
            const ctx = await openPage({ width, theme })
            const { page, context } = ctx
            await page.goto(`${BASE}/ko/mail/settings`, { waitUntil: 'domcontentloaded' })
            await waitForApp(page, { ready: 'main ul li' })
            await page.waitForTimeout(400)
            const handles = page.locator('main ul li button[aria-label$="순서 변경"]')
            const first = await handles.nth(0).boundingBox()
            const second = await handles.nth(1).boundingBox()
            await page.mouse.move(first.x + first.width / 2, first.y + first.height / 2)
            await page.mouse.down()
            await page.mouse.move(first.x + first.width / 2, first.y + first.height / 2 + 6, { steps: 3 })
            await page.mouse.move(second.x + second.width / 2, second.y + second.height / 2 + 12, { steps: 10 })
            await page.waitForTimeout(150)
            if (width === 1280) await shot(page, `settings-reorder-dragging-${width}-${theme}`)
            await page.mouse.up()
            await page.waitForTimeout(900)
            const orders = await mockLog(context.qa.scope, '/api/mail/accounts/order')
            const lastOrder = orders.at(-1)?.body?.accountIds ?? orders[0]?.body?.accountIds
            record(
                id,
                'mouse-drag-saves-order',
                JSON.stringify(lastOrder) === JSON.stringify([12, 11, 13]),
                JSON.stringify(orders.map((item) => item.body)),
            )
            const names = await page.evaluate(() => [...document.querySelectorAll('main ul li span.truncate')].map((element) => element.textContent))
            record(id, 'mouse-drag-updates-list', names[0] === '네이버 메일', names.join(','))
            await handles.nth(0).focus()
            await page.keyboard.press('ArrowDown')
            await page.waitForTimeout(900)
            const ordersAfterKey = await mockLog(context.qa.scope, '/api/mail/accounts/order')
            record(
                id,
                'keyboard-arrow-saves-order',
                JSON.stringify(ordersAfterKey.at(-1)?.body?.accountIds ?? ordersAfterKey[0]?.body?.accountIds) === JSON.stringify([11, 12, 13]) ||
                    ordersAfterKey.length >= 2,
                JSON.stringify(ordersAfterKey.map((item) => item.body)),
            )
            const focused = await page.evaluate(() => document.activeElement?.getAttribute('aria-label'))
            record(id, 'keyboard-focus-stays-on-handle', /순서 변경/.test(focused ?? ''), focused)
            await shot(page, `settings-reorder-after-${width}-${theme}`)
            await finish(ctx, id)
        }
    },
    settingsPrefs: async () => {
        const id = 'settings-prefs-1280'
        const ctx = await openPage({ width: 1280, theme: 'dark' })
        const { page } = ctx
        await page.goto(`${BASE}/ko/mail/settings`, { waitUntil: 'domcontentloaded' })
        await waitForApp(page, { ready: 'main ul li' })
        await page.selectOption('#autosync', '5')
        const stored = await page.evaluate(() => window.localStorage.getItem('mail-autosync-interval-min'))
        record(id, 'autosync-stored', stored === '5', `stored=${stored}`)
        await page.waitForFunction(() => !document.querySelector('#theme')?.disabled)
        await page.selectOption('#theme', 'light')
        await page.waitForTimeout(300)
        const light = await page.evaluate(() => ({ dataTheme: document.documentElement.dataset.theme, cls: document.documentElement.className }))
        record(id, 'theme-light-applied', light.dataTheme === 'light' && !light.cls.includes('dark'), JSON.stringify(light))
        await shot(page, 'settings-theme-light')
        await page.selectOption('#theme', 'system')
        await page.waitForTimeout(300)
        const system = await page.evaluate(() => ({
            dataTheme: document.documentElement.dataset.theme,
            stored: window.localStorage.getItem('theme'),
        }))
        record(id, 'theme-system-follows-os-dark', system.dataTheme === 'dark' && system.stored === 'system', JSON.stringify(system))
        await page.selectOption('#theme', 'dark')
        await page.selectOption('#language', 'en')
        await page.waitForURL(/\/en\/mail\/settings/, { timeout: 15000 }).catch(() => {})
        await waitForApp(page, { ready: 'main ul li' })
        record(id, 'language-switch-to-en', page.url().includes('/en/mail/settings'), page.url())
        await audit(page, `${id}-en`)
        await shot(page, 'settings-en-1280-dark', { fullPage: true })
        await page.getByRole('link', { name: /Back to mail/i }).click()
        await page.waitForURL((url) => url.pathname === '/en/mail', { timeout: 15000 }).catch(() => {})
        record(id, 'back-to-mail', /\/en\/mail(\?|$)/.test(page.url()), page.url())
        await finish(ctx, id)
    },
    settingsStates: async () => {
        const cases = [
            ['loading', { mock_delay: '60000', mock_delay_on: 'accounts' }, 'main [role=status]'],
            ['error', { mock_fail: 'accounts' }, 'main [role=alert]'],
            ['empty', { mock_accounts: '0' }, 'main :is([data-slot=empty], [data-slot=empty-state])'],
        ]
        for (const [name, cookies, selector] of cases) {
            const id = `settings-state-${name}`
            const ctx = await openPage({ width: 1280, theme: 'light', cookies })
            const { page } = ctx
            await page.goto(`${BASE}/ko/mail/settings`, { waitUntil: 'domcontentloaded' })
            await waitForApp(page, { ready: 'main', networkTimeout: 2500 })
            const found = await page
                .locator(selector)
                .first()
                .waitFor({ timeout: 25000 })
                .then(() => true)
                .catch(() => false)
            record(id, `shows-${selector}`, found, '')
            await audit(page, id)
            await shot(page, `settings-state-${name}`)
            await finish(ctx, id, { allowConsole: [/500/] })
        }
    },
    login: async () => {
        for (const width of WIDTHS)
            for (const theme of THEMES) {
                const id = `login-${width}-${theme}`
                const ctx = await openPage({ width, theme, session: null })
                const { page, context } = ctx
                await context.route('**/api/auth/sign-in/social', (route) =>
                    route.fulfill({
                        status: 500,
                        contentType: 'application/json',
                        body: JSON.stringify({ code: 'MOCK_FAIL', message: 'mock sign-in failure' }),
                    }),
                )
                await page.goto(`${BASE}/ko/login`, { waitUntil: 'domcontentloaded' })
                await waitForApp(page, { ready: 'main section button' })
                const card = await page.evaluate(() => {
                    const rect = document.querySelector('main section').getBoundingClientRect()
                    const vw = document.documentElement.clientWidth
                    return { left: rect.left, right: vw - rect.right, top: rect.top, bottom: window.innerHeight - rect.bottom, width: rect.width }
                })
                record(id, 'card-centered', Math.abs(card.left - card.right) <= 1 && Math.abs(card.top - card.bottom) <= 1, JSON.stringify(card))
                record(id, 'card-max-384', card.width <= 384 && card.width >= Math.min(384, width - 32) - 0.5, `w=${card.width}`)
                await audit(page, id)
                await shot(page, `login-${width}-${theme}`)
                if (width === 380 || width === 1280) {
                    await page.getByRole('button', { name: 'GitHub로 로그인' }).click()
                    await page.waitForSelector('[data-sonner-toast]', { timeout: 8000 }).catch(() => {})
                    await page.waitForTimeout(500)
                    const toast = await page.evaluate(() => {
                        const element = document.querySelector('[data-sonner-toast]')
                        if (!element) return null
                        const style = getComputedStyle(element)
                        const rect = element.getBoundingClientRect()
                        return {
                            text: element.textContent,
                            type: element.getAttribute('data-type'),
                            radius: style.borderTopLeftRadius,
                            borderStart: style.borderInlineStartWidth,
                            borderStartColor: style.borderInlineStartColor,
                            left: rect.left,
                            right: document.documentElement.clientWidth - rect.right,
                        }
                    })
                    record(id, 'login-failure-toast', toast?.text?.includes('로그인에 실패했습니다'), JSON.stringify(toast))
                    record(
                        id,
                        'toast-error-shape',
                        toast && parseFloat(toast.radius) <= 2 && toast.borderStart === '4px' && toast.left >= 0 && toast.right >= 0,
                        JSON.stringify(toast),
                    )
                    const enabled = await page.getByRole('button', { name: 'GitHub로 로그인' }).isEnabled()
                    record(id, 'login-button-reenabled-after-failure', enabled, '')
                    await shot(page, `login-toast-${width}-${theme}`)
                }
                await finish(ctx, id, { allowConsole: [/500/] })
            }
    },
    english: async () => {
        for (const [path, width, ready] of [
            ['/en/login', 380, 'main section button'],
            ['/en/mail/settings', 380, 'main ul li'],
            ['/en/mail/settings', 1024, 'main ul li'],
        ]) {
            const id = `en-${path.replaceAll('/', '_')}-${width}`
            const ctx = await openPage({ width, theme: 'light', session: path.includes('login') ? null : 'user', locale: 'en' })
            await ctx.page.goto(`${BASE}${path}`, { waitUntil: 'domcontentloaded' })
            await waitForApp(ctx.page, { ready })
            await audit(ctx.page, id)
            await shot(ctx.page, `en${path.replaceAll('/', '-')}-${width}`, { fullPage: true })
            await finish(ctx, id)
        }
        for (const width of [380, 1280]) {
            const id = `en-ai-${width}`
            const ctx = await openPage({ width, theme: 'dark', locale: 'en' })
            const { page } = ctx
            await page.goto(`${BASE}/en/mail?accountId=11`, { waitUntil: 'domcontentloaded' })
            await waitForApp(page, { ready: 'main [data-index="0"]' })
            await page
                .getByRole('button', { name: 'AI assistant' })
                .first()
                .click()
                .catch(() => page.getByRole('button', { name: /AI/ }).first().click())
            await page.waitForSelector('aside textarea', { state: 'visible', timeout: 20000 })
            await page.waitForTimeout(800)
            const geo = await page.evaluate(() => {
                const aside = [...document.querySelectorAll('aside')].find(
                    (element) => element.querySelector('textarea') && element.getBoundingClientRect().width > 0,
                )
                const clipped = [...aside.querySelectorAll('button, h2, [data-slot=badge] span')]
                    .filter((element) => element.scrollWidth > element.clientWidth + 1)
                    .map((element) => (element.getAttribute('aria-label') ?? element.textContent).trim().slice(0, 30))
                return { width: aside.getBoundingClientRect().width, clipped, chip: aside.querySelector('form [data-slot=badge]')?.textContent }
            })
            record(id, 'en-ai-no-clipped-controls', geo.clipped.length === 0, `${geo.clipped.join(' | ')} width=${geo.width} chip=${geo.chip}`)
            await audit(page, id)
            await shot(page, `en-ai-${width}`)
            await finish(ctx, id)
        }
    },
    focus: async () => {
        const readFocus = (page) =>
            page.evaluate(() => {
                const element = document.activeElement
                if (!element || element === document.body) return null
                const style = getComputedStyle(element)
                const outline = style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0
                const shadowParts =
                    style.boxShadow === 'none'
                        ? []
                        : style.boxShadow
                              .split(/,(?![^(]*\))/)
                              .filter((part) => !/ 0px 0px 0px 0px$/.test(part.trim()) && !/rgba\(0, 0, 0, 0\)|\/ 0\)/.test(part))
                const probe = document.createElement('span')
                probe.style.color = 'var(--sp-ring)'
                document.body.appendChild(probe)
                const ring = getComputedStyle(probe).color
                probe.remove()
                const borderRing = parseFloat(style.borderTopWidth) > 0 && style.borderTopColor === ring && parseFloat(style.borderBottomWidth) > 0
                return {
                    label: (element.getAttribute('aria-label') ?? element.textContent ?? element.tagName).trim().slice(0, 24),
                    lines: [outline, shadowParts.length > 0, borderRing].filter(Boolean).length,
                    visible: element.matches(':focus-visible'),
                }
            })
        for (const [name, path, ready, start, count] of [
            ['settings', '/ko/mail/settings', 'main ul li', null, 22],
            ['ai', MAIL_PATH, 'main [data-index="0"]', `${AI_ASIDE} button`, 11],
        ])
            for (const theme of THEMES) {
                const id = `focus-${name}-1280-${theme}`
                const ctx = await openPage({ width: 1280, theme })
                const { page } = ctx
                await page.goto(`${BASE}${path}`, { waitUntil: 'domcontentloaded' })
                await waitForApp(page, { ready })
                if (start) {
                    await openAi(page)
                    await waitInputEnabled(page)
                    await page.locator(start).first().focus()
                    await page.keyboard.press('Shift+Tab')
                }
                const stops = []
                for (let step = 0; step < count; step += 1) {
                    await page.keyboard.press('Tab')
                    await page.waitForTimeout(320)
                    const info = await readFocus(page)
                    if (info) stops.push(info)
                }
                const bad = stops.filter((stop) => stop.lines !== 1 || !stop.visible)
                record(
                    id,
                    'focus-one-line',
                    stops.length > 5 && bad.length === 0,
                    stops
                        .map((stop) => `${stop.label}:${stop.lines}${stop.visible ? '' : '(nv)'}`)
                        .join(' | ')
                        .slice(0, 900),
                )
                await finish(ctx, id)
            }
    },
    globalToastTooltipFont: async () => {
        const id = 'global-1280-dark'
        const ctx = await openPage({ width: 1280, theme: 'dark' })
        const { page } = ctx
        await page.goto(`${BASE}${MAIL_PATH}`, { waitUntil: 'domcontentloaded' })
        await waitForApp(page, { ready: 'main [data-index="0"]' })
        const font = await page.evaluate(() => ({
            body: getComputedStyle(document.body).fontFamily.slice(0, 200),
            lang: document.documentElement.lang,
            wordBreak: getComputedStyle(document.body).wordBreak,
        }))
        record(id, 'font-family', null, JSON.stringify(font))
        record(id, 'korean-keep-all', font.wordBreak === 'keep-all', font.wordBreak)
        const tooltipTarget = page.locator('header button[aria-label]').filter({ visible: true }).nth(2)
        await tooltipTarget.hover()
        await page.waitForSelector('[data-slot=tooltip-content]', { timeout: 3000 }).catch(() => {})
        await page.waitForTimeout(300)
        const tooltip = await page.evaluate(() => {
            const element = document.querySelector('[data-slot=tooltip-content]')
            if (!element) return null
            const style = getComputedStyle(element)
            const rect = element.getBoundingClientRect()
            return {
                text: element.textContent,
                radius: style.borderTopLeftRadius,
                shadow: style.boxShadow.slice(0, 40),
                right: document.documentElement.clientWidth - rect.right,
                top: rect.top,
            }
        })
        record(id, 'tooltip-shape', tooltip ? parseFloat(tooltip.radius) <= 2 && tooltip.right >= 0 : null, JSON.stringify(tooltip))
        await shot(page, 'global-tooltip', { clip: { x: 600, y: 0, width: 680, height: 120 } })
        await page.mouse.move(640, 500)
        const row = page.locator('main [data-index="1"]')
        await row.hover()
        await page.waitForTimeout(300)
        const archive = row.locator('button[aria-label="보관"]').first()
        if (await archive.isVisible().catch(() => false)) {
            await archive.click()
            await page.waitForSelector('[data-sonner-toast]', { timeout: 5000 }).catch(() => {})
            await page.waitForTimeout(400)
            const toast = await page.evaluate(() => {
                const element = document.querySelector('[data-sonner-toast]')
                if (!element) return null
                const style = getComputedStyle(element)
                const button = element.querySelector('button[data-button], [data-action]')
                const rect = element.getBoundingClientRect()
                return {
                    text: element.textContent,
                    radius: style.borderTopLeftRadius,
                    action: button?.textContent ?? null,
                    actionRadius: button ? getComputedStyle(button).borderTopLeftRadius : null,
                    height: rect.height,
                    direction: style.flexDirection,
                    align: style.alignItems,
                }
            })
            record(
                id,
                'undo-toast',
                toast?.action ? parseFloat(toast.radius) <= 2 && parseFloat(toast.actionRadius) <= 2 : false,
                JSON.stringify(toast),
            )
            await shot(page, 'global-undo-toast')
        } else record(id, 'undo-toast', null, 'archive menu item not found')
        await finish(ctx, id)
    },
}

for (const [name, run] of Object.entries(CHECKS)) {
    if (only.length && !only.includes(name)) continue
    const started = Date.now()
    try {
        await run()
    } catch (error) {
        record(name, 'run', false, String(error).split('\n').slice(0, 3).join(' ').slice(0, 400))
    }
    process.stderr.write(`. ${name} ${((Date.now() - started) / 1000).toFixed(1)}s\n`)
}
await browser.close()
const lines = results.map((item) => `${item.status} ${item.id} ${item.check}${item.detail ? ` :: ${item.detail}` : ''}`)
writeFileSync(join(OUTPUT, `checks-ai-settings-${TAG}-${only.length ? only.join('_') : 'all'}-lines.txt`), lines.join('\n'))
const count = (status) => results.filter((item) => item.status === status).length
console.log(lines.join('\n'))
console.log(`\nchecks=${results.length} PASS=${count('PASS')} FAIL=${count('FAIL')} INFO=${count('INFO')}`)
process.exitCode = results.some((item) => item.status === 'FAIL') ? 1 : 0
