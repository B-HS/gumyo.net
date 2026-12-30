import { cp } from 'node:fs/promises'
import { join } from 'node:path'
import { collectAssets } from '@scripts/pwa/collect-assets'
import { OPEN_MESSAGE_TYPE, PDF_ASSETS_PATH, PUSH_CACHE_NAME, PUSH_CONFIG_PATH, SHELL_CACHE_NAME } from '@shared/memo/constants/offline'
import { MEMO_CATALOGS } from '@shared/memo/i18n/catalogs'

const ROOT = join(import.meta.dir, '../..')
const NEXT_DIR = join(ROOT, '.next')
const ROUTE_DIR = join(NEXT_DIR, 'server/app/sites/memo/app/[[...path]]')
const PUBLIC_DIR = join(ROOT, 'public/sites/memo')
const TEMPLATE = join(import.meta.dir, 'sw-template.js')
/** The page is made for each request, so there is no HTML to begin from. */
const SOURCE_FILES = ['page_client-reference-manifest.js', 'page/build-manifest.json', 'page/react-loadable-manifest.json']
const PUBLIC_FILES = ['/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch-icon.png']
const ASCII = Array.from({ length: 95 }, (_, index) => String.fromCharCode(index + 32)).join('')
/** Stands only in the editor, which is a chunk of `import()`. */
const EDITOR_MARK = 'memo-folded-headings'
/** Each stands only in a large file that most memos never need: the one that draws diagrams, and those that open and change PDFs. */
const LEFT_OUT_MARKS = ['Load mermaid once', 'GlobalWorkerOptions', 'WorkerMessageHandler', 'You can use `PDFDocument.load(']
const PDF_ASSETS = ['cmaps', 'standard_fonts']
const VERSION_LENGTH = 16

const sources = await Promise.all(SOURCE_FILES.map((file) => Bun.file(join(ROUTE_DIR, file)).text()))
const files = await collectAssets({ nextDir: NEXT_DIR, sources, text: `${JSON.stringify(MEMO_CATALOGS)}${ASCII}`, leftOutMarks: LEFT_OUT_MARKS })

const codes = await Promise.all(files.filter((file) => file.endsWith('.js')).map((file) => Bun.file(join(NEXT_DIR, file)).text()))
if (!codes.some((code) => code.includes(EDITOR_MARK))) throw new Error('목록에 메모 편집기의 코드가 없다')
if (!files.some((file) => file.endsWith('.css'))) throw new Error('목록에 메모의 CSS 가 없다')

const assets = [...files.map((file) => `/_next/${file}`), ...PUBLIC_FILES]
const template = (await Bun.file(TEMPLATE).text())
    .replaceAll('__SHELL_CACHE__', SHELL_CACHE_NAME)
    .replaceAll('__PUSH_CACHE__', PUSH_CACHE_NAME)
    .replaceAll('__PUSH_CONFIG_PATH__', PUSH_CONFIG_PATH)
    .replaceAll('__OPEN_MESSAGE_TYPE__', OPEN_MESSAGE_TYPE)
const hasher = new Bun.CryptoHasher('sha256').update(JSON.stringify(assets)).update(template)
for (const path of PUBLIC_FILES) hasher.update(await Bun.file(join(PUBLIC_DIR, path)).bytes())
const version = hasher.digest('hex').slice(0, VERSION_LENGTH)

for (const folder of PDF_ASSETS)
    await cp(join(ROOT, 'node_modules/pdfjs-dist', folder), join(PUBLIC_DIR, PDF_ASSETS_PATH, folder), { recursive: true })

await Bun.write(join(PUBLIC_DIR, 'sw-assets.json'), `${JSON.stringify({ version, assets }, null, 2)}\n`)
await Bun.write(join(PUBLIC_DIR, 'sw.js'), template.replaceAll('__VERSION__', version))

process.stdout.write(`메모의 서비스 워커 ${version}: 파일 ${assets.length}개\n`)
