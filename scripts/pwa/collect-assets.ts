import { join, posix } from 'node:path'

type CollectOptions = {
    nextDir: string
    /** Contents of the files that name the first scripts and styles, as a page or a manifest of the build. */
    sources: readonly string[]
    /** The characters for which the fonts are kept. */
    text: string
    /** Each stands in a script that is too large to keep. What asks for it has to do without it when there is no connection. */
    leftOutMarks?: readonly string[]
}

const STATIC_REFERENCE = /static\/(?:chunks|media|css)\/[\w.~/-]+\.(?:js|css|woff2|wasm|png|svg|json)/g
const FONT_FACE = /@font-face\s*\{[^}]*\}/g
const UNICODE_RANGE = /unicode-range:\s*([^;}]+)/
/** Browsers that run the site read this format, so the older ones beside it are never asked for. */
const MODERN_FONT = /url\([^)]*\.woff2[^)]*\)/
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
    const usedCss = css.replace(FONT_FACE, (fontFace) => (isFontUsed(fontFace, codePoints) ? (MODERN_FONT.exec(fontFace)?.[0] ?? fontFace) : ''))
    return [...usedCss.matchAll(CSS_URL)]
        .map(([, url = '']) => url.trim())
        .filter((url) => !EXTERNAL_URL.test(url))
        .map((url) => posix.join(posix.dirname(file), url))
}

const listScriptReferences = (code: string) => [...code.matchAll(STATIC_REFERENCE)].map(([reference]) => reference)

/**
 * Lists the static files that a site needs without a connection. It follows the paths written inside the code and the CSS, because Turbopack
 * leaves the chunks of `import()` out of the manifests of a page. Fonts split by `unicode-range` are kept only when `text` uses them.
 */
export const collectAssets = async ({ nextDir, sources, text, leftOutMarks = [] }: CollectOptions) => {
    const codePoints = [...new Set(text)].map((character) => character.codePointAt(0) ?? 0)
    const found = new Set(sources.flatMap(listScriptReferences))

    for (const file of found) {
        const source = Bun.file(join(nextDir, file))
        if (!(await source.exists())) throw new Error(`${file} 이 빌드 결과에 없다`)

        if (file.endsWith('.js')) {
            const code = await source.text()
            if (leftOutMarks.some((mark) => code.includes(mark))) found.delete(file)
            else listScriptReferences(code).forEach((reference) => found.add(reference))
        }
        if (file.endsWith('.css')) listCssReferences(file, await source.text(), codePoints).forEach((reference) => found.add(reference))
    }

    return [...found].toSorted()
}
