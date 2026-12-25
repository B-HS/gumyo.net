import { join } from 'node:path'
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
const VERSION_LENGTH = 16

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
const hasher = new Bun.CryptoHasher('sha256').update(JSON.stringify(assets))
for (const path of PUBLIC_FILES) hasher.update(await Bun.file(join(PUBLIC_DIR, path)).bytes())
hasher.update(await Bun.file(join(NEXT_DIR, `${ROUTE_DIR}${MANIFEST_PATH}.body`)).bytes())
const version = hasher.digest('hex').slice(0, VERSION_LENGTH)

await Bun.write(join(PUBLIC_DIR, 'sw-assets.json'), `${JSON.stringify({ version, assets }, null, 2)}\n`)
await Bun.write(join(PUBLIC_DIR, 'sw.js'), (await Bun.file(TEMPLATE).text()).replaceAll('__VERSION__', version))

process.stdout.write(`서비스 워커 ${version}: 파일 ${assets.length}개\n`)
