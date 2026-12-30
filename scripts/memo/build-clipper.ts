import { mkdir, rm } from 'node:fs/promises'
import { join } from 'node:path'
import tailwind from '@tailwindcss/postcss'
import postcss from 'postcss'
import sharp from 'sharp'
import { SITES } from '@shared/constants/site'
import { createZipWriter } from '@shared/lib/zip/write-zip'
import { MEMO_CATALOGS } from '@shared/memo/i18n/catalogs'

const ROOT = join(import.meta.dir, '../..')
const SOURCE_DIR = join(import.meta.dir, 'clipper')
const TARGET_DIR = join(ROOT, 'dist/memo-clipper')
const ZIP_PATH = `${TARGET_DIR}.zip`
const ICON = join(ROOT, 'public/sites/memo/icons/icon-512.png')
const ICON_SIZES = [16, 32, 48, 128]
const VERSION = '1.0.0'
const HUB_URL = process.env.NEXT_PUBLIC_HUB_API_URL ?? 'https://api.gumyo.net'
const LOCALES = ['ko', 'en', 'ja'] as const
const SCREENS = ['popup', 'options'] as const

const icons = Object.fromEntries(ICON_SIZES.map((size) => [String(size), `icons/${size}.png`]))
const manifest = {
    manifest_version: 3,
    name: '__MSG_name__',
    description: '__MSG_description__',
    version: VERSION,
    default_locale: 'en',
    minimum_chrome_version: '116',
    homepage_url: SITES.memo.origin,
    icons,
    action: { default_popup: 'popup.html', default_icon: icons },
    options_ui: { page: 'options.html', open_in_tab: true },
    background: { service_worker: 'background.js', type: 'module' },
    commands: { _execute_action: { suggested_key: { default: 'Alt+Shift+M' } } },
    /** `activeTab` opens a page only when the user presses the button or the menu there. */
    permissions: ['activeTab', 'scripting', 'storage', 'contextMenus'],
    host_permissions: [`${new URL(HUB_URL).origin}/*`],
    content_security_policy: { extension_pages: "script-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'" },
}

const files = new Map<string, string | Blob>()

const result = await Bun.build({
    entrypoints: ['popup.tsx', 'options.tsx', 'background.ts'].map((name) => join(SOURCE_DIR, name)),
    target: 'browser',
    format: 'esm',
    minify: true,
    define: {
        'process.env.NODE_ENV': '"production"',
        'process.env.NEXT_PUBLIC_HUB_API_URL': JSON.stringify(HUB_URL),
        'process.env.HUB_API_URL': '""',
    },
})
if (!result.success) throw new AggregateError(result.logs, '클리퍼를 묶지 못했다')
for (const output of result.outputs) files.set(output.path.replace(/^\.\//, ''), new Blob([await output.arrayBuffer()]))

const stylePath = join(SOURCE_DIR, 'clipper.css')
const { css } = await postcss([tailwind({ optimize: { minify: true } })]).process(await Bun.file(stylePath).text(), { from: stylePath })
files.set('clipper.css', css)

SCREENS.forEach((screen) =>
    files.set(
        `${screen}.html`,
        `<!doctype html><html data-palette="neutral" data-radius="micro"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="clipper.css"><script type="module" src="${screen}.js"></script></head><body></body></html>`,
    ),
)
files.set(
    'messages.json',
    JSON.stringify(Object.fromEntries(LOCALES.map((locale) => [locale, { memo: { clipper: MEMO_CATALOGS[locale].memo.clipper } }]))),
)
LOCALES.forEach((locale) => {
    const { title, about } = MEMO_CATALOGS[locale].memo.clipper
    files.set(`_locales/${locale}/messages.json`, JSON.stringify({ name: { message: title }, description: { message: about } }))
})
for (const size of ICON_SIZES) files.set(`icons/${size}.png`, new Blob([new Uint8Array(await sharp(ICON).resize(size, size).png().toBuffer())]))
files.set('manifest.json', JSON.stringify(manifest, null, 2))

await rm(TARGET_DIR, { recursive: true, force: true })
await mkdir(TARGET_DIR, { recursive: true })
const zip = createZipWriter()
const now = new Date()
for (const [path, content] of files) {
    await Bun.write(join(TARGET_DIR, path), content)
    await zip.add(path, content, now)
}
await Bun.write(ZIP_PATH, zip.finish())
console.info(`메모 클리퍼 ${VERSION}: 파일 ${files.size}개, ${HUB_URL}`)
