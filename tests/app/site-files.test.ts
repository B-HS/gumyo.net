import { describe, expect, test } from 'bun:test'
import { dirname, join } from 'node:path'
import { Glob } from 'bun'
import { SITE_IDS, type SiteId } from '@shared/constants/site'
import { SITE_PROXY_CONFIG } from '@shared/proxy/site-proxy-config'

const ROOT = join(import.meta.dir, '../..')
const ROOT_LAYOUT_FOLDERS: Partial<Record<string, string>> = {
    'iidx-rank': '[locale]/',
    'mail': '[locale]/',
    'portfolio': '[locale]/',
    'rbms': '[locale]/',
    'resume': '[lang]/',
    'scan-cropper': '[locale]/',
    'trip': '[locale]/',
}
const SITES_WITH_OWN_FONT: readonly SiteId[] = ['resume']
const SHARED_STYLES = 'src/shared/styles/'
const SHARED_CSS_PATTERNS = ['src/shared/**/*.css', 'src/app/*.css']
const SHARED_LAYERS = "@source '../../../{widgets,features,entities,shared}';"
const RELATIVE_CSS_IMPORT = /@import\s+(?:url\(\s*)?['"]?(\.[^'")\s;]+)/g
const OTHER_SITES = /@source not '\.\.\/\.\.\/\.\.\/\{widgets,features,entities,shared\}\/\{([^}]+)\}';/

const readText = (path: string) => Bun.file(join(ROOT, path)).text()
const hasFile = (path: string) => Bun.file(join(ROOT, path)).exists()
const listFiles = (pattern: string) => Array.fromAsync(new Glob(pattern).scan({ cwd: ROOT }))

const readImports = async (file: string) =>
    [...(await readText(file)).matchAll(RELATIVE_CSS_IMPORT)].map(([, path = '']) => join(dirname(file), path))

describe.each(SITE_IDS)('%s', (site) => {
    const routeFolder = `src/app/sites/${site}`
    const layoutFolder = `${routeFolder}/${ROOT_LAYOUT_FOLDERS[site] ?? ''}`

    test('root layout 과 404 화면이 있다', async () => {
        const files = ['layout.tsx', 'not-found.tsx', '[...rest]/page.tsx'].map((name) => `${layoutFolder}${name}`)

        expect(await Promise.all(files.map(hasFile))).not.toContain(false)
        expect(await readText(`${layoutFolder}layout.tsx`)).toContain(`import '@app/sites/${site}/globals.css'`)
    })

    test('아이콘이 하나 있다', async () => {
        const icons = ['favicon.ico', 'icon.svg'].map((name) => `public/sites/${site}/${name}`)

        expect((await Promise.all(icons.map(hasFile))).filter(Boolean)).toHaveLength(1)
    })

    test('CSS 는 자동 탐색을 끄고 자기 폴더와 공통 레이어만 읽는다', async () => {
        const css = await readText(`${routeFolder}/globals.css`)

        expect(css).toStartWith("@import 'tailwindcss' source(none);")
        expect(css.split('\n')).toEqual(expect.arrayContaining(["@source '.';", SHARED_LAYERS]))
        expect(OTHER_SITES.exec(css)?.[1]?.split(',')).toEqual(SITE_IDS.filter((id) => id !== site))
    })

    test('CSS 는 공통 스타일과 자기 폴더의 파일만 가져온다', async () => {
        const imports = await Promise.all((await listFiles(`${routeFolder}/**/*.css`)).map(readImports))
        const isAllowed = (path: string) => path.startsWith(`${routeFolder}/`) || path.startsWith(SHARED_STYLES)

        expect(imports.flat().filter((path) => !isAllowed(path))).toEqual([])
    })

    test('본문 글꼴은 공통 파일에서 가져온다', async () => {
        const imports = await readImports(`${routeFolder}/globals.css`)

        expect(imports.includes(`${SHARED_STYLES}fonts.css`)).toBe(!SITES_WITH_OWN_FONT.includes(site))
    })
})

test.each(SITE_IDS.filter((site) => SITE_PROXY_CONFIG[site].hasNonce))(
    'nonce 를 쓰는 %s 는 / 를 미리 만든 전역 404 에 맡기지 않는다',
    async (site) => {
        expect(await hasFile(`src/app/sites/${site}/page.tsx`)).toBe(true)
    },
)

test.each(SHARED_CSS_PATTERNS)('%s 는 사이트의 CSS 를 가져오지 않는다', async (pattern) => {
    const files = await listFiles(pattern)
    const imports = await Promise.all(files.map(readImports))

    expect(files).not.toBeEmpty()
    expect(imports.flat().filter((path) => !path.startsWith(SHARED_STYLES))).toEqual([])
})

test('public 최상위에는 사이트 폴더만 있다', async () => {
    const files = await listFiles('public/**/*')

    expect(files.filter((file) => !file.startsWith('public/sites/'))).toEqual([])
})
