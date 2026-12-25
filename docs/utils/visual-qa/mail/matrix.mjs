import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import {
    attachConsole,
    BASE,
    consoleErrors,
    contextOptionsFor,
    createRecorder,
    expectedHeaderHeight,
    focusWalk,
    isDesktop,
    launch,
    measure,
    openContext,
    openScreen,
    OUTPUT,
    SHOTS,
    switcherEdges,
    THEMES,
    topBars,
    WIDTHS,
} from './lib.mjs'
import { SCREENS, screenAppliesTo } from './screens.mjs'

const args = process.argv.slice(2)
const pick = (flag) => {
    const index = args.indexOf(flag)
    return index >= 0 ? args[index + 1].split(',') : null
}
const onlyScreens = pick('--screens')
const onlyWidths = pick('--widths')?.map(Number)
const onlyThemes = pick('--themes')
const outName = pick('--out')?.[0] ?? 'matrix'
const concurrency = Number(pick('--concurrency')?.[0] ?? 4)
const withFocus = args.includes('--focus')

const widths = onlyWidths ?? WIDTHS
const themes = THEMES.filter((theme) => !onlyThemes || onlyThemes.includes(theme))
const screens = SCREENS.filter((screen) => !onlyScreens || onlyScreens.includes(screen.name))

const jobs = []
const skipped = []
for (const screen of screens)
    for (const width of widths) {
        if (!screenAppliesTo(screen, width)) {
            skipped.push(`${screen.name}-${width}`)
            continue
        }
        for (const theme of themes) jobs.push({ screen, width, theme })
    }

const browser = await launch()
const { results, record } = createRecorder()
const raw = []

const warmUp = async () => {
    const context = await openContext(browser, { width: 1280, theme: 'dark' })
    const page = await context.newPage()
    for (const path of ['/ko/login', '/ko/mail', '/ko/mail/settings'])
        await page.goto(`${BASE}${path}`, { waitUntil: 'load', timeout: 120000 }).catch(() => {})
    await context.close()
}

const runJob = async ({ screen, width, theme }) => {
    const id = `${screen.name}-${width}-${theme}`
    const context = await openContext(browser, contextOptionsFor(screen, { width, theme }))
    const page = await context.newPage()
    const messages = attachConsole(page, { allowStatus: screen.allowStatus ?? [] })
    const started = Date.now()
    try {
        const { response, isReady, prepareError } = await openScreen(page, screen)
        record(id, 'http', response?.status() === 200 ? true : false, `status=${response?.status()} url=${page.url().replace(BASE, '')}`)
        record(id, 'ready', isReady, isReady ? '' : `selector not visible: ${screen.ready}`)
        if (screen.prepare) record(id, 'prepare', !prepareError, prepareError ?? '')
        const metrics = await measure(page)
        const bars = screen.isMail ? await topBars(page) : null
        const edges = screen.isMail && isDesktop(width) ? await switcherEdges(page) : null
        await page.screenshot({ path: `${SHOTS}${id}.png`, fullPage: true })
        const focus = withFocus && screen.name === 'mail' ? await focusWalk(page, 14) : null

        const errors = consoleErrors(messages)
        record(
            id,
            'console-errors',
            errors.length === 0,
            errors
                .map((item) => `${item.type}: ${item.text}`)
                .join(' || ')
                .slice(0, 600),
        )
        const warnings = messages.filter((item) => item.type === 'warning')
        if (warnings.length)
            record(
                id,
                'console-warnings',
                null,
                warnings
                    .map((item) => item.text)
                    .join(' || ')
                    .slice(0, 400),
            )
        record(id, 'doc-overflow-x', metrics.docOverflow <= 0, `+${metrics.docOverflow}px`)
        record(id, 'panel-overflow-x', metrics.panelOverflow.length === 0, metrics.panelOverflow.join(' | '))
        const expectedTheme = theme
        record(
            id,
            'theme-applied',
            metrics.theme.dataTheme === expectedTheme && metrics.theme.className.split(' ').includes(expectedTheme),
            JSON.stringify(metrics.theme),
        )
        if (metrics.header) {
            const expected = expectedHeaderHeight(width)
            record(
                id,
                'header-height',
                Math.abs(metrics.header.height - expected) <= 0.5,
                `h=${metrics.header.height} inner=${metrics.header.innerHeight} expected=${expected}`,
            )
        } else if (screen.isMail || screen.name === 'settings') {
            record(id, 'header-height', false, 'header[data-sticky-chrome=header] missing')
        }
        if (bars && isDesktop(width) && screen.isMail) {
            const bottoms = bars.bars.map((bar) => bar.bottom)
            const spread = bottoms.length ? Math.max(...bottoms) - Math.min(...bottoms) : 0
            const labels = bars.bars.map((bar) => `${bar.label}@${bar.bottom.toFixed(1)}(h${bar.height})`).join(' ')
            record(
                id,
                'bar-bottoms-aligned',
                bottoms.length >= 2 ? spread <= 0.5 : null,
                `spread=${spread.toFixed(2)} headerBottom=${bars.headerBottom?.toFixed(1)} ${labels}`,
            )
        }
        if (edges)
            record(
                id,
                'switcher-edge-x',
                Math.abs(edges.cellRight - edges.sidebarRight) <= 0.5,
                `cell=${edges.cellRight.toFixed(1)} (${edges.cellLabel}) sidebar=${edges.sidebarRight.toFixed(1)}`,
            )
        else if (screen.isMail && isDesktop(width)) record(id, 'switcher-edge-x', null, 'no sidebar or header cell')
        record(id, 'radius>2', metrics.radius.length === 0, metrics.radius.join(' | '))
        if (metrics.overlayRadius.length) record(id, 'radius>2-in-overlay', null, metrics.overlayRadius.join(' | '))
        record(id, 'weight>=700', metrics.weight.length === 0, metrics.weight.join(' | '))
        record(id, 'shadow-outside-overlay', metrics.shadow.length === 0, metrics.shadow.join(' | '))
        record(id, 'double-border', metrics.doubleBorders.length === 0, metrics.doubleBorders.join(' | '))
        if (metrics.rowHeights.length) record(id, 'row-control-heights', null, metrics.rowHeights.join(' | '))
        if (metrics.innerOverflow.length) record(id, 'inner-overflow-hidden', null, metrics.innerOverflow.join(' | '))
        if (metrics.brightInDark.length) record(id, 'bright-surface-in-dark', null, metrics.brightInDark.join(' | '))
        if (metrics.darkInLight.length) record(id, 'dark-surface-in-light', null, metrics.darkInLight.join(' | '))
        if (metrics.textClipped.length) record(id, 'short-text-truncated', null, metrics.textClipped.join(' | '))
        const blockedApi = context.qa.blocked.filter((item) => item.path.startsWith('/api/'))
        record(id, 'api-only-localhost', blockedApi.length === 0, blockedApi.map((item) => `${item.host}${item.path}`).join(' | '))
        const blockedHosts = [...new Set(context.qa.blocked.map((item) => `${item.host}(${item.type})`))]
        if (blockedHosts.length) record(id, 'blocked-external', null, blockedHosts.join(' '))
        if (focus) {
            const bad = focus.filter((stop) => stop.lines !== 1 || !stop.visible)
            record(
                id,
                'focus-lines',
                bad.length === 0,
                focus.map((stop) => `${stop.label || stop.tag}:${stop.lines}${stop.visible ? '' : '(not-visible)'}`).join(' | '),
            )
        }
        raw.push({
            id,
            ms: Date.now() - started,
            console: messages,
            bars,
            edges,
            focus,
            ...metrics,
            apiHosts: [...new Set(context.qa.apiRequests.map((item) => item.host))],
        })
    } catch (error) {
        record(id, 'run', false, String(error).split('\n')[0].slice(0, 300))
        await page.screenshot({ path: `${SHOTS}${id}.png`, fullPage: true }).catch(() => {})
        raw.push({ id, error: String(error), console: messages })
    }
    await context.close()
    process.stdout.write(`. ${id} ${((Date.now() - started) / 1000).toFixed(1)}s\n`)
}

const startedAt = Date.now()
await warmUp()
let cursor = 0
await Promise.all(
    Array.from({ length: concurrency }, async () => {
        while (cursor < jobs.length) {
            const job = jobs[cursor]
            cursor += 1
            await runJob(job)
        }
    }),
)
await browser.close()

results.sort((a, b) => a.id.localeCompare(b.id) || a.check.localeCompare(b.check))
raw.sort((a, b) => a.id.localeCompare(b.id))
writeFileSync(join(OUTPUT, `${outName}.json`), JSON.stringify({ results, raw, skipped }, null, 1))
const lines = results.map((item) => `${item.status} ${item.id} ${item.check}${item.detail ? ` :: ${item.detail}` : ''}`)
writeFileSync(join(OUTPUT, `${outName}-lines.txt`), lines.join('\n'))

const count = (status) => results.filter((item) => item.status === status).length
const byCheck = {}
for (const item of results) {
    if (item.status !== 'FAIL') continue
    byCheck[item.check] ??= []
    byCheck[item.check].push(item)
}
const summary = [
    `jobs=${jobs.length} skipped(screen-width)=${skipped.length} checks=${results.length} PASS=${count('PASS')} FAIL=${count('FAIL')} INFO=${count('INFO')} elapsed=${((Date.now() - startedAt) / 1000).toFixed(0)}s`,
    `jobs with any FAIL: ${new Set(results.filter((item) => item.status === 'FAIL').map((item) => item.id)).size}/${jobs.length}`,
    '',
    '## FAIL by check',
]
for (const [check, items] of Object.entries(byCheck).sort((a, b) => b[1].length - a[1].length)) {
    summary.push(`\n### ${check} (${items.length})`)
    const byDetail = {}
    for (const item of items) {
        for (const part of (item.detail || '(no detail)').split(' | ')) {
            const key = part
                .replace(/@[\d.]+-[\d.]+ overlap=\d+px/, '')
                .replace(/\d+\.\d+/g, (value) => String(Math.round(Number(value))))
                .slice(0, 260)
            byDetail[key] ??= new Set()
            byDetail[key].add(item.id)
        }
    }
    for (const [detail, ids] of Object.entries(byDetail)
        .sort((a, b) => b[1].size - a[1].size)
        .slice(0, 25)) {
        const list = [...ids]
        const screensHit = [...new Set(list.map((id) => id.split('-').slice(0, -2).join('-')))]
        const widthsHit = [...new Set(list.map((id) => id.split('-').at(-2)))].sort((a, b) => a - b)
        const themesHit = [...new Set(list.map((id) => id.split('-').at(-1)))]
        summary.push(`- (${list.length}) ${detail}\n    screens=${screensHit.join(',')} widths=${widthsHit.join(',')} themes=${themesHit.join(',')}`)
    }
}
summary.push('\n## INFO checks (count)')
const infoCounts = {}
for (const item of results.filter((entry) => entry.status === 'INFO')) infoCounts[item.check] = (infoCounts[item.check] ?? 0) + 1
for (const [check, value] of Object.entries(infoCounts)) summary.push(`- ${check}: ${value}`)
writeFileSync(join(OUTPUT, `${outName}-summary.txt`), summary.join('\n'))
console.log(summary.join('\n'))
