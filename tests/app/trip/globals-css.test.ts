import { beforeAll, describe, expect, test } from 'bun:test'
import { dirname, join } from 'node:path'
import { compile } from 'tailwindcss'

const CSS_FOLDER = join(import.meta.dir, '../../../src/app/sites/trip')
const TAILWIND_ENTRY = 'tailwindcss'

let css = ''

const loadStylesheet = async (id: string, base: string) => {
    const path = Bun.resolveSync(id === TAILWIND_ENTRY ? `${TAILWIND_ENTRY}/index.css` : id, base)

    return { path, base: dirname(path), content: await Bun.file(path).text() }
}

beforeAll(async () => {
    const compiler = await compile(await Bun.file(join(CSS_FOLDER, 'globals.css')).text(), { base: CSS_FOLDER, loadStylesheet })
    css = compiler.build(['dark:bg-card']).replace(/\s+/g, ' ')
})

describe('trip globals.css', () => {
    test('어두운 테마의 클래스는 화면에만 걸리고 인쇄에는 걸리지 않는다', () => {
        expect(css.includes(String.raw`@media screen { .dark\:bg-card:is(.dark *, [data-theme='dark'] *`)).toBe(true)
    })

    test('모든 요소의 모션을 끄는 reset 규칙이 없다', () => {
        expect(css.includes('animation-duration: 0.01ms')).toBe(false)
    })

    test('공통 조각이 쓰는 본문과 배치 클래스가 있다', () => {
        expect(['.prose-body a {', '.sp-prose', '.sp-shell {'].filter((selector) => !css.includes(selector))).toEqual([])
    })

    test('한국어만 단어 안에서 줄을 바꾸지 않는다', () => {
        expect(css.includes(':where([lang]:lang(ko)) { word-break: keep-all; }')).toBe(true)
        expect(css.includes(':where([lang]:not(:lang(ko))) { word-break: normal; }')).toBe(true)
    })
})
