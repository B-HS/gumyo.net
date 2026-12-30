import { join } from 'node:path'
import { writeServiceWorker } from '@scripts/pwa/write-service-worker'
import { collectSiteAssets } from '@scripts/scan-cropper/collect-site-assets'
import { SCAN_CROPPER_CATALOGS } from '@shared/scan-cropper/i18n/catalogs'

const ROOT = join(import.meta.dir, '../..')
const NEXT_DIR = join(ROOT, '.next')
const ROUTE_DIR = 'server/app/sites/scan-cropper'
const PUBLIC_DIR = join(ROOT, 'public/sites/scan-cropper')
const TEMPLATE = join(import.meta.dir, 'sw-template.js')
const MANIFEST_PATH = '/manifest.webmanifest'
const PUBLIC_FILES = [
    '/icon.svg',
    '/apple-touch-icon.png',
    '/icons/icon-192.png',
    '/icons/icon-512.png',
    '/icons/icon-maskable-512.png',
    '/og/photo-scanner-og.png',
    '/screenshots/home-wide.png',
    '/screenshots/home-mobile.png',
]
const PAGE_COUNT = 6
const DIGITS = '0123456789'
const DECODER_MARKS = { HEIC: 'libheif', TIFF: '_binBE' }

const { pageCount, files } = await collectSiteAssets({
    nextDir: NEXT_DIR,
    routeDir: ROUTE_DIR,
    text: `${JSON.stringify(SCAN_CROPPER_CATALOGS)}${DIGITS}`,
})
if (pageCount !== PAGE_COUNT) throw new Error(`미리 만든 화면이 ${PAGE_COUNT}개가 아니라 ${pageCount}개다`)

const codes = await Promise.all(files.filter((file) => file.endsWith('.js')).map((file) => Bun.file(join(NEXT_DIR, file)).text()))
const missingDecoders = Object.entries(DECODER_MARKS).filter(([, mark]) => !codes.some((code) => code.includes(mark)))
if (missingDecoders.length > 0) throw new Error(`목록에 해석 코드가 없다: ${missingDecoders.map(([name]) => name).join(', ')}`)

const assets = [...files.map((file) => `/_next/${file}`), ...PUBLIC_FILES, MANIFEST_PATH]
const keptFiles = [...PUBLIC_FILES.map((path) => join(PUBLIC_DIR, path)), join(NEXT_DIR, `${ROUTE_DIR}${MANIFEST_PATH}.body`)]
const version = await writeServiceWorker({
    publicDir: PUBLIC_DIR,
    template: await Bun.file(TEMPLATE).text(),
    ingredients: [JSON.stringify(assets), ...(await Promise.all(keptFiles.map((path) => Bun.file(path).bytes())))],
    assets,
})

process.stdout.write(`서비스 워커 ${version}: 파일 ${assets.length}개\n`)
