import { mkdir } from 'node:fs/promises'
import { basename, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import type { Page } from 'playwright-core'
import sharp from 'sharp'
import { getCompareDirectory, HIDE_DEV_TOOLS, openSession, type Session, type Theme, THEMES } from './browser'
import { APP_SIDES, type AppSide, readReport, readSlotNumber, type Role, ROLES } from './slot'

const APP_NAMES = { old: '옛 앱', new: '새 앱' } as const satisfies Record<AppSide, string>
const PAIR_SEPARATOR = '::'
const COLOR_THRESHOLD = 24
const CHANNELS = 3
const DIFFERENCE_COLOR = [230, 0, 60] as const
const FADE = 0.25
const GAP = 24
const GAP_COLOR = '#808080'
const IDLE_TIMEOUT_MS = 5000
const RESIZED_IDLE_TIMEOUT_MS = 1500
const SETTLE_MS = 300
const MAX_RETAKE_COUNT = 6
const PERCENT = 100
const BLANK_PAGE = 'about:blank'
const MAX_PAGE_HEIGHT = 16_000
const MAX_RESIZE_COUNT = 5
const MIN_REGION_RATIO = 0.4
const UNSAFE_NAME = /[^\p{L}\p{N}._-]+/gu
const MAX_NAME_LENGTH = 80
const USAGE = `사용법
  bun --no-env-file docs/utils/local-hub/compare.ts --slot <번호> [--as guest|user|editor|operator|staff|admin] [--width 1440,390] [--theme light,dark] [--locale ko-KR] [--viewport] [--before <파일>] [--name <이름>] <주소>...

두 앱의 주소가 다르면 /옛-주소${PAIR_SEPARATOR}/새-주소 로 적는다`

const { values, positionals } = parseArgs({
    args: Bun.argv.slice(2),
    allowPositionals: true,
    options: {
        slot: { type: 'string' },
        as: { type: 'string', default: 'guest' },
        width: { type: 'string', default: '1440,390' },
        theme: { type: 'string', default: THEMES.join(',') },
        locale: { type: 'string', default: 'ko-KR' },
        viewport: { type: 'boolean', default: false },
        before: { type: 'string' },
        name: { type: 'string' },
    },
})

type BeforeCapture = (session: Session) => Promise<unknown>
type Viewport = { width: number; height: number }
type Target = { label: string; paths: Record<AppSide, string>; file: string }
type Capture = Awaited<ReturnType<typeof capture>>
type Row = {
    target: string
    width: number
    theme: Theme
    difference: number
    picture: string
    isMoved: boolean
    old: Omit<Capture, 'image'>
    new: Omit<Capture, 'image'>
}

const normalizePath = (path: string) => {
    const { pathname, search } = new URL(path, 'http://localhost')
    return `${pathname}${search}`
}

const toFileName = (path: string) => {
    const name = path.replaceAll(UNSAFE_NAME, '_').replace(/^_|_$/g, '')
    if (name.length > MAX_NAME_LENGTH) return `${name.slice(0, MAX_NAME_LENGTH)}-${Bun.hash(path).toString(36)}`
    return name === '' ? 'home' : name
}

const createTarget = (value: string): Target => {
    const [oldPath = '/', newPath = oldPath] = value.split(PAIR_SEPARATOR)
    return { label: value, paths: { old: oldPath, new: newPath }, file: toFileName(newPath) }
}

const waitForRequests = async ({ page }: Session, timeout = IDLE_TIMEOUT_MS) =>
    page.waitForLoadState('networkidle', { timeout }).catch(() => undefined)

const settle = async (session: Session, timeout = IDLE_TIMEOUT_MS) => {
    const { page } = session
    await waitForRequests(session, timeout)
    await page.evaluate(async () => {
        const step = window.innerHeight
        for (let top = 0; top < document.documentElement.scrollHeight; top += step) {
            window.scrollTo({ top, behavior: 'instant' })
            await new Promise((done) => requestAnimationFrame(done))
        }
        window.scrollTo({ top: 0, behavior: 'instant' })
        await document.fonts.ready
    })
    await waitForRequests(session, timeout)
    await page.waitForTimeout(SETTLE_MS)
}

const loadBeforeCapture = async (): Promise<BeforeCapture | null> => {
    if (values.before === undefined) return null
    const { default: beforeCapture }: { default?: BeforeCapture } = await import(resolve(values.before))
    if (typeof beforeCapture !== 'function') throw new Error(`${values.before} 가 함수를 export default 하지 않는다`)
    return beforeCapture
}

const runBeforeCapture = async (session: Session, beforeCapture: BeforeCapture) => {
    await beforeCapture(session).catch((error: unknown) => {
        const reason = error instanceof Error ? error.message : String(error)
        throw new Error(`${APP_NAMES[session.app]}에서 --before 가 실패했다. ${session.page.url()}\n${Bun.stripANSI(reason)}`)
    })
    if (!values.viewport) return settle(session)
    await waitForRequests(session)
    await session.page.waitForTimeout(SETTLE_MS)
}

const measureRegion = async ({ page }: Session) =>
    page.evaluate((minRatio) => {
        const minArea = window.innerWidth * window.innerHeight * minRatio
        const regions = [...document.querySelectorAll('body *')].flatMap((element) => {
            const { clientWidth, clientHeight: shown, scrollHeight } = element
            const [area, hidden] = [clientWidth * shown, scrollHeight - shown]
            const isScrolled = hidden > 1 && area >= minArea && ['auto', 'scroll'].includes(getComputedStyle(element).overflowY)
            return isScrolled ? [{ area, shown, hidden }] : []
        })
        return regions.toSorted((left, right) => right.area - left.area)[0] ?? { shown: 0, hidden: 0 }
    }, MIN_REGION_RATIO)

const showWholePage = async (session: Session, { width, height }: Viewport) => {
    const resize = async (nextHeight: number) => {
        await session.page.setViewportSize({ width, height: nextHeight })
        await settle(session, RESIZED_IDLE_TIMEOUT_MS)
    }
    let region = await measureRegion(session)
    let shownHeight = height
    for (let count = 0; region.hidden > 0 && shownHeight < MAX_PAGE_HEIGHT && count < MAX_RESIZE_COUNT; count += 1) {
        const nextHeight = Math.min(MAX_PAGE_HEIGHT, shownHeight + region.hidden)
        await resize(nextHeight)
        const nextRegion = await measureRegion(session)
        if (nextRegion.hidden > 0 && nextRegion.shown <= region.shown) return resize(shownHeight)
        region = nextRegion
        shownHeight = nextHeight
    }
}

const takeStillPicture = async (page: Page) => {
    const take = async () => page.screenshot({ fullPage: !values.viewport, animations: 'disabled', caret: 'hide', style: HIDE_DEV_TOOLS })
    let picture = await take()
    for (let count = 0; count < MAX_RETAKE_COUNT; count += 1) {
        await page.waitForTimeout(SETTLE_MS)
        const next = await take()
        if (next.equals(picture)) return next
        picture = next
    }
    return picture
}

const capture = async (session: Session, viewport: Viewport, path: string, beforeCapture: BeforeCapture | null) => {
    const { page } = session
    await page.goto(BLANK_PAGE)
    await page.setViewportSize(viewport)
    session.takeProblems()
    const response = await page.goto(path, { waitUntil: 'load' })
    await settle(session)
    if (beforeCapture !== null) await runBeforeCapture(session, beforeCapture)
    if (!values.viewport) await showWholePage(session, viewport)
    const { hidden } = await measureRegion(session)
    const facts = await page.evaluate(() => ({
        path: `${location.pathname}${location.search}`,
        title: document.title,
        overflow: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth),
        height: document.documentElement.scrollHeight,
    }))
    const image = await takeStillPicture(page)
    return { status: response?.status() ?? 0, ...facts, height: facts.height + hidden, ...session.takeProblems(), image }
}

const readPixels = async (image: Buffer, width: number, height: number) =>
    sharp({ create: { width, height, channels: CHANNELS, background: GAP_COLOR } })
        .composite([{ input: image, left: 0, top: 0 }])
        .removeAlpha()
        .raw()
        .toBuffer()

const drawComparison = async (images: Record<AppSide, Buffer>, path: string) => {
    const sizes = await Promise.all(APP_SIDES.map((side) => sharp(images[side]).metadata()))
    const width = Math.max(...sizes.map((size) => size.width ?? 0))
    const height = Math.max(...sizes.map((size) => size.height ?? 0))
    const [left, right] = await Promise.all(APP_SIDES.map((side) => readPixels(images[side], width, height)))
    if (left === undefined || right === undefined) throw new Error('그림을 읽지 못했다')
    const marked = Buffer.alloc(left.length)
    let changed = 0
    for (let index = 0; index < left.length; index += CHANNELS) {
        const isChanged = [0, 1, 2].some((channel) => Math.abs((left[index + channel] ?? 0) - (right[index + channel] ?? 0)) > COLOR_THRESHOLD)
        if (isChanged) changed += 1
        for (const channel of [0, 1, 2] as const) {
            marked[index + channel] = isChanged ? DIFFERENCE_COLOR[channel] : 255 - (255 - (right[index + channel] ?? 0)) * FADE
        }
    }
    const raw = { width, height, channels: CHANNELS } as const
    await sharp({ create: { width: width * 3 + GAP * 2, height, channels: CHANNELS, background: GAP_COLOR } })
        .composite([left, right, marked].map((input, index) => ({ input, raw, left: index * (width + GAP), top: 0 })))
        .png()
        .toFile(path)
    return (changed / (width * height)) * PERCENT
}

const withoutImage = ({ image: _, ...rest }: Capture) => rest

const readRole = (): Role => {
    const role = ROLES.find((candidate) => candidate === values.as)
    if (role === undefined) throw new Error(`--as 는 ${ROLES.join(', ')} 가운데 하나다`)
    return role
}

const readThemes = () => THEMES.filter((theme) => values.theme.split(',').includes(theme))

const formatPair = (before: string | number, after: string | number) => (before === after ? String(before) : `${before} -> ${after}`)

const toTable = (rows: Row[]) =>
    [
        '| 주소 | 폭 | 테마 | 상태 | 이동한 주소 | 픽셀 차이 | 높이 | 콘솔 오류 | 실패한 요청 | 막은 외부 요청 | 가로 넘침 |',
        '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |',
        ...rows.map(({ target, width, theme, difference, isMoved, old: before, new: after }) =>
            [
                '',
                target.replaceAll('|', '\\|'),
                width,
                theme,
                formatPair(before.status, after.status),
                isMoved ? formatPair(before.path, after.path).replaceAll('|', '\\|') : '-',
                `${difference.toFixed(2)}%`,
                formatPair(before.height, after.height),
                formatPair(before.consoleErrors.length, after.consoleErrors.length),
                formatPair(before.failedRequests.length, after.failedRequests.length),
                formatPair(before.blockedRequests.length, after.blockedRequests.length),
                formatPair(before.overflow, after.overflow),
                '',
            ]
                .join(' | ')
                .trim(),
        ),
    ].join('\n')

const listProblems = (rows: Row[]) => {
    const lines = rows.flatMap((row) =>
        APP_SIDES.flatMap((side) => {
            const { consoleErrors, failedRequests, blockedRequests } = row[side]
            const problems = [...consoleErrors, ...failedRequests, ...blockedRequests.map((url) => `막음 ${url}`)]
            return problems.map((problem) => `- ${APP_NAMES[side]} ${row.target}: ${problem.split('\n')[0]}`)
        }),
    )
    return [...new Set(lines)].join('\n')
}

const main = async () => {
    const slot = readSlotNumber(values.slot)
    if (positionals.length === 0) throw new Error(USAGE)
    const [report, beforeCapture] = await Promise.all([readReport(slot), loadBeforeCapture()])
    const role = readRole()
    const targets = positionals.map(createTarget)
    const directory = getCompareDirectory(report, values.name ?? `${role}-${new Date().toISOString().slice(0, 19).replaceAll(':', '')}`)
    await mkdir(directory, { recursive: true })

    const variants = values.width.split(',').flatMap((width) => readThemes().map((theme) => ({ width: Number(width), theme })))
    const compareVariant = async ({ width, theme }: (typeof variants)[number]) => {
        const sessions = await Promise.all(APP_SIDES.map((app) => openSession({ slot, app, role, width, theme, locale: values.locale })))
        const [oldSession, newSession] = sessions
        const viewport = oldSession?.page.viewportSize() ?? null
        if (oldSession === undefined || newSession === undefined || viewport === null) throw new Error('두 앱을 열지 못했다')
        const rows: Row[] = []
        try {
            for (const { label, paths, file } of targets) {
                const [before, after] = await Promise.all([
                    capture(oldSession, viewport, paths.old, beforeCapture),
                    capture(newSession, viewport, paths.new, beforeCapture),
                ])
                const picture = resolve(directory, `${file}-${width}-${theme}.png`)
                const difference = await drawComparison({ old: before.image, new: after.image }, picture)
                const [oldFacts, newFacts] = [withoutImage(before), withoutImage(after)]
                const isMoved = oldFacts.path !== normalizePath(paths.old) || newFacts.path !== normalizePath(paths.new)
                rows.push({ target: label, width, theme, difference, picture, isMoved, old: oldFacts, new: newFacts })
            }
        } finally {
            await Promise.all(sessions.map((session) => session.close()))
        }
        return rows
    }

    const [first, ...rest] = variants
    if (first === undefined) throw new Error(USAGE)
    const compareVariants = async () => {
        const firstRows = await compareVariant(first)
        const restRows = await Promise.all(rest.map(compareVariant))
        return [...firstRows, ...restRows.flat()]
    }
    const unsortedRows = await compareVariants().catch(async (error: unknown) => {
        await readReport(slot)
        throw error
    })
    const rows = unsortedRows.toSorted(
        (left, right) => targets.findIndex(({ label }) => label === left.target) - targets.findIndex(({ label }) => label === right.target),
    )

    const problems = listProblems(rows)
    const steps = values.before === undefined ? [] : [`찍기 전에 실행한 파일: ${basename(values.before)}`]
    const document = [`# ${report.site} ${role}`, ...steps, toTable(rows), ...(problems === '' ? [] : [problems])].join('\n\n')
    await Promise.all([
        Bun.write(resolve(directory, 'report.md'), `${document}\n`),
        Bun.write(resolve(directory, 'report.json'), JSON.stringify(rows, null, 4)),
    ])
    console.log(`${document}\n\n그림과 표: ${directory}`)
}

try {
    await main()
    process.exit(0)
} catch (error) {
    console.error(error instanceof Error ? error.message : error)
    process.exit(1)
}
