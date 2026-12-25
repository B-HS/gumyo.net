// Usage: bun --no-env-file storage/matrix.mjs [--screens a,b] [--widths 380,768,1024,1280,1920] [--themes dark,light] [--out matrix] [--shots shots]
//        [--concurrency 3] [--coarse]
// Captures and measures every screen x width x theme from screens.mjs.
// Writes <out>.json, <out>-lines.txt (PASS / FAIL / INFO), <out>-summary.txt and <shots>/<screen>-<width>-<theme>.png
import { writeFileSync } from 'node:fs'
import {
    BASE,
    consoleErrors,
    CONTEXT_PANEL_WIDTH,
    expectedHeaderHeight,
    measure,
    openContext,
    openScreen,
    SITE,
    shotsDir,
    RAIL_WIDTH,
    touchTargets,
    WIDTHS,
} from './lib.mjs'
import { createRecorder, getOutputPath, THEMES, watchConsole } from '../lib.mjs'
import { launchBrowser } from '../../local-hub/browser'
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
const shots = shotsDir(pick('--shots')?.[0] ?? 'shots')
const concurrency = Number(pick('--concurrency')?.[0] ?? 3)
const coarse = args.includes('--coarse')

const widths = onlyWidths ?? WIDTHS
const themes = onlyThemes ?? THEMES
const unknown = (onlyScreens ?? []).filter((name) => !SCREENS.some((screen) => screen.name === name))
if (unknown.length) {
    console.error(`unknown screens: ${unknown.join(', ')}`)
    process.exit(1)
}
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

const browser = await launchBrowser()
const { results, record } = createRecorder()
const raw = []

const warmUp = async () => {
    const context = await openContext(browser, { width: 1280, theme: 'light' })
    const page = await context.newPage()
    for (const path of ['/', '/login', '/storage', '/mypage', '/qa-not-found-page'])
        await page.goto(`${BASE}${path}`, { waitUntil: 'load', timeout: 180000 }).catch(() => {})
    await context.close()
}

const runJob = async ({ screen, width, theme }) => {
    const id = `${screen.name}-${width}-${theme}`
    const context = await openContext(browser, { ...screen, width, theme, coarse })
    const page = await context.newPage()
    const messages = watchConsole(page)
    const started = Date.now()
    try {
        const { status, isReady, prepareError } = await openScreen(page, screen)
        const expectStatus = screen.expectStatus ?? 200
        const finalPath = new URL(page.url()).pathname
        record(id, 'http', status === expectStatus, `status=${status} expected=${expectStatus} url=${page.url().replace(BASE, '')}`)
        if (screen.expectPath) record(id, 'final-path', finalPath === screen.expectPath, `path=${finalPath} expected=${screen.expectPath}`)
        record(id, 'ready', isReady, isReady ? '' : 'ready condition not met')
        if (screen.prepare) record(id, 'prepare', !prepareError, prepareError ?? '')
        const metrics = await measure(page)
        const assertions = screen.assert
            ? await screen
                  .assert(page, { width, theme, coarse })
                  .catch((error) => [{ check: 'state:assert', pass: false, detail: String(error).split('\n')[0].slice(0, 200) }])
            : []
        await page.screenshot({
            path: `${shots}${id}.png`,
            fullPage: typeof screen.fullPage === 'function' ? screen.fullPage(width) : (screen.fullPage ?? true),
        })
        const touch = coarse ? await touchTargets(page) : null

        const errors = consoleErrors(messages)
        record(
            id,
            'console-errors',
            errors.length === 0,
            errors
                .map((item) => `${item.type}: ${item.text}`)
                .join(' || ')
                .slice(0, 700),
        )
        const warnings = messages.filter((item) => item.type === 'warning')
        if (warnings.length)
            record(
                id,
                'console-warnings',
                null,
                warnings
                    .map((item) => item.text.slice(0, 160))
                    .join(' || ')
                    .slice(0, 500),
            )
        record(id, 'doc-overflow-x', metrics.docOverflow <= 0, `+${metrics.docOverflow}px`)
        record(id, 'panel-overflow-x', metrics.panelOverflow.length === 0, metrics.panelOverflow.join(' | '))
        const isThemeApplied = metrics.theme.dataTheme === theme
        record(id, 'theme-applied', isThemeApplied, JSON.stringify(metrics.theme))
        if (screen.hasHeader) {
            const expected = expectedHeaderHeight(width)
            if (!metrics.header) record(id, 'header-height', false, 'no visible header')
            else
                record(
                    id,
                    'header-height',
                    metrics.header.marked && Math.abs(metrics.header.height - expected) <= 0.5,
                    `h=${metrics.header.height} inner=${metrics.header.innerHeight} expected=${expected} data-sticky-chrome=${metrics.header.marked ? 'header' : 'missing'} position=${metrics.header.position}`,
                )
        } else if (metrics.header) {
            record(id, 'header-present', null, `h=${metrics.header.height}`)
        }
        for (const assertion of assertions) record(id, assertion.check, assertion.pass, assertion.detail)
        const lines = metrics.lines
        if (screen.hasHeader && lines && width >= 768) {
            const brandOk = !!lines.brand && Math.abs(lines.brand.right - RAIL_WIDTH) <= 0.5 && lines.brand.borderEnd === 1
            const treeOk = !screen.isWorkbench || !lines.tree || (Math.abs(lines.tree.right - RAIL_WIDTH) <= 0.5 && lines.tree.borderEnd === 1)
            record(
                id,
                'vline-x256',
                brandOk && treeOk,
                `brand=${lines.brand ? `${lines.brand.right.toFixed(1)}/b${lines.brand.borderEnd}` : 'none'} tree=${lines.tree ? `${lines.tree.right.toFixed(1)}/b${lines.tree.borderEnd}` : 'none'}`,
            )
        }
        if (screen.isWorkbench) {
            record(id, 'workbench-no-doc-scroll', metrics.docScrollY <= 0, `scrollHeight-clientHeight=${metrics.docScrollY}px`)
            const bars = lines?.bars ?? []
            const expectedCount = 1 + (width >= 768 ? 1 : 0) + (lines?.rail ? 1 : 0)
            const misplaced = bars.filter((bar) => Math.abs(bar.bottom - lines.expectedBarBottom) > 0.5 || bar.borderBottom !== 1)
            record(
                id,
                'hline-y84',
                bars.length >= expectedCount && misplaced.length === 0,
                `expected y=${lines?.expectedBarBottom?.toFixed(1)} bars=${bars.length}/${expectedCount} ${bars.map((bar) => `${bar.label}@${bar.bottom.toFixed(1)}/b${bar.borderBottom}`).join(' ')}`,
            )
            if (lines?.rail)
                record(
                    id,
                    'rail-line',
                    Math.abs(lines.rail.left - (lines.viewportWidth - CONTEXT_PANEL_WIDTH)) <= 0.5 &&
                        Math.abs(lines.rail.width - CONTEXT_PANEL_WIDTH) <= 0.5 &&
                        lines.rail.borderStart === 1,
                    `left=${lines.rail.left.toFixed(1)} width=${lines.rail.width.toFixed(1)} border-s=${lines.rail.borderStart} viewport=${lines.viewportWidth}`,
                )
            const collapsed = metrics.scrollViewports.filter((viewport) => viewport.height < viewport.parentHeight - 1 || viewport.height === 0)
            record(
                id,
                'scroll-viewports',
                collapsed.length === 0,
                metrics.scrollViewports
                    .map(
                        (viewport) =>
                            `${viewport.owner} h=${viewport.height}/${viewport.parentHeight} sh=${viewport.scrollHeight}${viewport.isScrollable ? ' scrollable' : ''}`,
                    )
                    .join(' | '),
            )
        }
        record(id, 'radius', metrics.radius.length === 0, metrics.radius.join(' | '))
        record(id, 'weight>600', metrics.weight.length === 0, metrics.weight.join(' | '))
        record(id, 'shadow-elevation', metrics.shadow.length === 0, metrics.shadow.join(' | '))
        if (metrics.shadowAllowed.length) record(id, 'shadow-on-floating', null, metrics.shadowAllowed.join(' | '))
        record(id, 'ring-1px', metrics.ringThick.length === 0, metrics.ringThick.join(' | '))
        if (metrics.rings.length) record(id, 'ring-lines', null, metrics.rings.join(' | '))
        if (metrics.scrollersX.length) record(id, 'scroll-x-containers', null, metrics.scrollersX.join(' | '))
        record(id, 'double-border', metrics.doubleBorders.length === 0, metrics.doubleBorders.join(' | '))
        if (metrics.scrollCoincidentBorders.length) record(id, 'scroll-coincident-borders', null, metrics.scrollCoincidentBorders.join(' | '))
        if (touch) {
            record(
                id,
                'touch-target>=44',
                touch.pointerCoarse ? touch.tooSmall.length === 0 : false,
                `${touch.pointerCoarse ? '' : 'pointer:coarse NOT matched | '}checked=${touch.checked} ${touch.tooSmall.join(' | ')}`,
            )
            record(id, 'touch-centers>=44', touch.crowded.length === 0, touch.crowded.join(' | '))
        }
        if (metrics.rowHeights.length) record(id, 'row-control-heights', null, metrics.rowHeights.join(' | '))
        if (metrics.innerOverflow.length) record(id, 'inner-overflow-hidden', null, metrics.innerOverflow.join(' | '))
        if (metrics.brightInDark.length) record(id, 'bright-surface-in-dark', null, metrics.brightInDark.join(' | '))
        if (metrics.darkInLight.length) record(id, 'dark-surface-in-light', null, metrics.darkInLight.join(' | '))
        if (metrics.textClipped.length) record(id, 'short-text-truncated', null, metrics.textClipped.join(' | '))
        if (metrics.unnamedControls.length)
            record(id, 'unnamed-controls', null, `${metrics.unnamedControls.length}: ${metrics.unnamedControls.join(' | ')}`)
        record(id, 'body-font', null, `${metrics.bodyFontSize} ${metrics.bodyFont}`)
        const blockedApi = context.qa.blocked.filter((item) => item.path.startsWith('/api/'))
        record(id, 'api-only-localhost', blockedApi.length === 0, blockedApi.map((item) => `${item.host}${item.path}`).join(' | '))
        const blockedHosts = [...new Set(context.qa.blocked.map((item) => `${item.host}(${item.type})`))]
        if (blockedHosts.length) record(id, 'blocked-external', null, blockedHosts.join(' '))
        raw.push({ id, ms: Date.now() - started, console: messages, assertions, touch, blocked: context.qa.blocked, ...metrics })
    } catch (error) {
        record(id, 'run', false, String(error).split('\n')[0].slice(0, 300))
        await page.screenshot({ path: `${shots}${id}.png`, fullPage: true }).catch(() => {})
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
writeFileSync(getOutputPath(SITE, `${outName}.json`), JSON.stringify({ results, raw, skipped, coarse, shots }, null, 1))
const lines = results.map((item) => `${item.status} ${item.id} ${item.check}${item.detail ? ` :: ${item.detail}` : ''}`)
writeFileSync(getOutputPath(SITE, `${outName}-lines.txt`), lines.join('\n'))

const count = (status) => results.filter((item) => item.status === status).length
const byCheck = {}
for (const item of results) {
    if (item.status !== 'FAIL') continue
    byCheck[item.check] ??= []
    byCheck[item.check].push(item)
}
const summary = [
    `jobs=${jobs.length} skipped(screen-width)=${skipped.length} checks=${results.length} PASS=${count('PASS')} FAIL=${count('FAIL')} INFO=${count('INFO')} coarse=${coarse} elapsed=${((Date.now() - startedAt) / 1000).toFixed(0)}s`,
    `jobs with any FAIL: ${new Set(results.filter((item) => item.status === 'FAIL').map((item) => item.id)).size}/${jobs.length}`,
    `skipped: ${skipped.join(' ') || '-'}`,
    '',
    '## FAIL by check',
]
const jobScreen = (id) => id.split('-').slice(0, -2).join('-')
for (const [check, items] of Object.entries(byCheck).sort((a, b) => b[1].length - a[1].length)) {
    summary.push(`\n### ${check} (${items.length})`)
    const byDetail = {}
    for (const item of items) {
        for (const part of (item.detail || '(no detail)').split(' | ')) {
            const key = part
                .replace(/@[\d.]+-[\d.]+ overlap=\d+px/, '')
                .replace(/\d+\.\d+/g, (value) => (Number(value) >= 2 ? String(Math.round(Number(value))) : value))
                .slice(0, 260)
            byDetail[key] ??= new Set()
            byDetail[key].add(item.id)
        }
    }
    for (const [detail, ids] of Object.entries(byDetail)
        .sort((a, b) => b[1].size - a[1].size)
        .slice(0, 25)) {
        const list = [...ids]
        const screensHit = [...new Set(list.map(jobScreen))]
        const widthsHit = [...new Set(list.map((id) => id.split('-').at(-2)))].sort((a, b) => a - b)
        const themesHit = [...new Set(list.map((id) => id.split('-').at(-1)))]
        summary.push(`- (${list.length}) ${detail}\n    screens=${screensHit.join(',')} widths=${widthsHit.join(',')} themes=${themesHit.join(',')}`)
    }
}
summary.push('\n## INFO checks (count)')
const infoCounts = {}
for (const item of results.filter((entry) => entry.status === 'INFO')) infoCounts[item.check] = (infoCounts[item.check] ?? 0) + 1
for (const [check, value] of Object.entries(infoCounts)) summary.push(`- ${check}: ${value}`)
writeFileSync(getOutputPath(SITE, `${outName}-summary.txt`), summary.join('\n'))
console.log(summary.join('\n'))
if (count('FAIL') > 0) process.exitCode = 1
