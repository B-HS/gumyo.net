import { join, posix } from 'node:path'
import { Glob } from 'bun'

type CollectOptions = { nextDir: string; routeDir: string; text: string }

const STATIC_REFERENCE = /static\/(?:chunks|media|css)\/[\w.~/-]+\.(?:js|css|woff2|wasm|png|svg|json)/g
const FONT_FACE = /@font-face\s*\{[^}]*\}/g
const UNICODE_RANGE = /unicode-range:\s*([^;}]+)/
const CSS_URL = /url\(\s*["']?([^"')?#]+)/g
const EXTERNAL_URL = /^(?:data:|https?:|\/\/)/
const HEX_RADIX = 16

const parseRange = (range: string) => {
    const [start = '', end = start] = range.trim().replace(/^U\+/i, '').split('-')
    return { start: parseInt(start.replaceAll('?', '0'), HEX_RADIX), end: parseInt(end.replaceAll('?', 'F'), HEX_RADIX) }
}

const isFontUsed = (fontFace: string, codePoints: readonly number[]) => {
    const ranges = UNICODE_RANGE.exec(fontFace)?.[1]?.split(',').map(parseRange)
    return ranges === undefined || ranges.some(({ start, end }) => codePoints.some((codePoint) => codePoint >= start && codePoint <= end))
}

const listCssReferences = (file: string, css: string, codePoints: readonly number[]) => {
    const usedCss = css.replace(FONT_FACE, (fontFace) => (isFontUsed(fontFace, codePoints) ? fontFace : ''))
    return [...usedCss.matchAll(CSS_URL)]
        .map(([, url = '']) => url.trim())
        .filter((url) => !EXTERNAL_URL.test(url))
        .map((url) => posix.join(posix.dirname(file), url))
}

const listScriptReferences = (code: string) => [...code.matchAll(STATIC_REFERENCE)].map(([reference]) => reference)

/**
 * Lists the static files one site needs offline. It starts from the prerendered pages and follows the paths written inside the code and the CSS,
 * because Turbopack leaves the chunks of `import()` out of the manifests of a page. Fonts split by `unicode-range` are kept only when `text` uses them.
 */
export const collectSiteAssets = async ({ nextDir, routeDir, text }: CollectOptions) => {
    const pages = await Array.fromAsync(new Glob('**/*.html').scan({ cwd: join(nextDir, routeDir), absolute: true }))
    if (pages.length === 0) throw new Error(`${routeDir} 에 미리 만든 화면이 없다`)

    const codePoints = [...new Set(text)].map((character) => character.codePointAt(0) ?? 0)
    const html = await Promise.all(pages.map((page) => Bun.file(page).text()))
    const found = new Set(html.flatMap(listScriptReferences))

    for (const file of found) {
        const source = Bun.file(join(nextDir, file))
        if (!(await source.exists())) throw new Error(`${file} 이 빌드 결과에 없다`)

        if (file.endsWith('.js')) listScriptReferences(await source.text()).forEach((reference) => found.add(reference))
        if (file.endsWith('.css')) listCssReferences(file, await source.text(), codePoints).forEach((reference) => found.add(reference))
    }

    return { pageCount: pages.length, files: [...found].toSorted() }
}
