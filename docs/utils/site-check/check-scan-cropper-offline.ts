import { join, resolve } from 'node:path'
import { type BrowserContext, chromium, type Page } from 'playwright-core'
import sharp from 'sharp'

const PAGES = [
    { path: '/', lang: 'en' },
    { path: '/ko', lang: 'ko' },
    { path: '/ja', lang: 'ja' },
    { path: '/pwa', lang: 'en' },
    { path: '/ko/pwa', lang: 'ko' },
    { path: '/ja/pwa', lang: 'ja' },
]
const FIXTURE_DIR = resolve(import.meta.dir, '../../../tests/fixtures/scan-cropper')
const PHOTOS = ['document.heic', 'document.tiff']
const ASSET_LIST_PATH = '/sw-assets.json'
const MISSING_ASSET_PATH = '/_next/static/chunks/offline-check-missing.js'
const STATIC_CACHE_PREFIX = 'photo-scanner-static-'
const MAX_ASSETS = 100
const MAX_ASSET_BYTES = 5 * 1024 * 1024
const BYTES_PER_KIB = 1024
const OFFLINE_STATUS = 503
const TIMEOUT_MS = 30_000
const VIEWPORT = { width: 1440, height: 900 }
const RESOURCE_ERROR = 'Failed to load resource'
const IGNORED_WARNINGS = ['was preloaded using link preload but not used', 'Service Worker registration blocked by Playwright']

const [baseUrl, shotDir] = Bun.argv.slice(2)
if (baseUrl === undefined) {
    console.error('사용법: bun check-scan-cropper-offline.ts http://scan-cropper.localhost:3000 [그림을 둘 폴더]')
    process.exit(1)
}

const problems: string[] = []

const checkAssets = async () => {
    const { version, assets }: { version: string; assets: string[] } = await (await fetch(new URL(ASSET_LIST_PATH, baseUrl))).json()
    const sizes = await Promise.all(
        assets.map(async (path) => {
            const response = await fetch(new URL(path, baseUrl))
            if (!response.ok) problems.push(`${response.status} ${path}`)
            return (await response.arrayBuffer()).byteLength
        }),
    )
    const total = sizes.reduce((sum, size) => sum + size, 0)
    if (assets.length > MAX_ASSETS || total > MAX_ASSET_BYTES) problems.push('저장 목록이 너무 크다. 다른 사이트의 파일이 들어왔는지 본다')
    console.log(`저장 목록 ${version}: ${assets.length}개 ${Math.round(total / BYTES_PER_KIB)}KiB`)
    return assets.length
}

const openPage = async (context: BrowserContext) => {
    const page = await context.newPage()
    page.setDefaultTimeout(TIMEOUT_MS)
    page.on('pageerror', (error) => problems.push(`${page.url()} ${String(error)}`))
    page.on('console', (message) => {
        const text = message.text()
        if (
            ['error', 'warning'].includes(message.type()) &&
            !text.startsWith(RESOURCE_ERROR) &&
            !IGNORED_WARNINGS.some((warning) => text.includes(warning))
        )
            problems.push(`${page.url()} ${text}`)
    })
    return page
}

const createContext = async (serviceWorkers: 'allow' | 'block') =>
    browser.newContext({ baseURL: baseUrl, locale: 'en-US', viewport: VIEWPORT, reducedMotion: 'reduce', serviceWorkers })

const capture = async (page: Page, path: string, name: string) => {
    await page.goto(path, { waitUntil: 'load' })
    await page.evaluate(() => document.fonts.ready)
    const file = shotDir === undefined ? undefined : join(shotDir, `${name}${path.replaceAll('/', '-')}.png`)
    const images = page.locator('main img')
    const hasEmptyImage = await images.evaluateAll((elements) =>
        elements.some((element) => element instanceof HTMLImageElement && element.naturalWidth === 0),
    )
    if (hasEmptyImage) problems.push(`${name} ${path}: 그림을 불러오지 못했다`)
    return page.screenshot({ fullPage: true, path: file, mask: [images] })
}

const scanPhoto = async (page: Page, photo: string) => {
    await page.goto('/')
    await page.locator('input[type=file]').first().setInputFiles(join(FIXTURE_DIR, photo))
    await page.getByRole('button', { name: 'Scan', exact: true }).first().click()
    await page.getByLabel('Scan result preview').waitFor()
    const waiting = page.waitForEvent('download')
    await page.getByRole('button', { name: /^Download PNG/ }).click()
    const download = await waiting
    const { width, height, format } = await sharp(await download.path()).metadata()
    const { entropy } = await sharp(await download.path()).stats()
    if (format !== 'png' || entropy === 0) problems.push(`${photo}: 저장한 그림이 비었다`)
    if (shotDir !== undefined) await page.screenshot({ path: join(shotDir, `${photo}.png`) })
    console.log(`${photo} 스캔 -> ${download.suggestedFilename()} ${width}x${height}`)
}

const checkOffline = async (assetCount: number) => {
    const onlineContext = await createContext('block')
    const onlinePage = await openPage(onlineContext)
    const onlineShots: Buffer[] = []
    for (const { path } of PAGES) onlineShots.push(await capture(onlinePage, path, 'online'))
    await onlineContext.close()

    const context = await createContext('allow')
    const page = await openPage(context)
    await page.goto('/')
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
    const storedCount = await page.evaluate(async (prefix) => {
        const name = (await caches.keys()).find((key) => key.startsWith(prefix))
        return name === undefined ? 0 : (await (await caches.open(name)).keys()).length
    }, STATIC_CACHE_PREFIX)
    if (storedCount !== assetCount) problems.push(`저장한 파일이 ${assetCount}개가 아니라 ${storedCount}개다`)

    await context.setOffline(true)
    const missingStatus = await page.evaluate(async (path) => (await fetch(path)).status, MISSING_ASSET_PATH)
    if (missingStatus !== OFFLINE_STATUS) problems.push(`오프라인이 아니다: ${missingStatus}`)

    for (const [index, { path, lang }] of PAGES.entries()) {
        const isSame = (await capture(page, path, 'offline')).equals(onlineShots[index])
        const actual = await page.evaluate(() => ({ lang: document.documentElement.lang, heading: document.querySelector('h1')?.textContent ?? '' }))
        if (actual.lang !== lang || actual.heading === '') problems.push(`${path}: ${actual.lang} ${actual.heading}`)
        if (!isSame) problems.push(`${path}: 오프라인 화면이 온라인과 다르다`)
        console.log(`${path} | ${actual.lang} | ${actual.heading} | ${isSame ? '온라인과 같음' : '온라인과 다름'}`)
    }
    for (const photo of PHOTOS) await scanPhoto(page, photo)
    await context.close()
}

const browser = await chromium.launch({ channel: 'chrome' })
try {
    await checkOffline(await checkAssets())
} finally {
    await browser.close()
}

if (problems.length > 0) {
    console.error(`\n${problems.join('\n')}\n\n문제 ${problems.length}건`)
    process.exit(1)
}
console.log('문제 없음')
