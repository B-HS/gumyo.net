import { describe, it, expect } from 'bun:test'
import { flattenRuleColumns, measureStyleCost } from '@shared/mail/lib/style-cost'

type FakeRule = { selectorText: string; style: { cssText: string }; cssRules: FakeRule[] }

const NESTING_DEPTH = 20

const withElements = (css: string, elementCount: number) => `<style>${css}</style>${'<b>a</b>'.repeat(elementCount)}`

const NEWSLETTER_RULES = Array.from({ length: 2_600 }, (_, index) => `.c${index}{color:#333;padding:4px}`).join('')
const NEWSLETTER_COST = measureStyleCost(withElements(NEWSLETTER_RULES, 4_000))

const buildNestedRules = (selectorText: string, depth: number): FakeRule[] =>
    depth === 0 ? [] : [{ selectorText, style: { cssText: 'color: red;' }, cssRules: buildNestedRules(selectorText, depth - 1) }]

const measureFakeRules = (rules: FakeRule[], elementCount: number) => {
    const originalReplaceSync = CSSStyleSheet.prototype.replaceSync
    CSSStyleSheet.prototype.replaceSync = function () {
        Object.assign(this, { cssRules: rules })
    }
    try {
        return measureStyleCost(withElements('', elementCount))
    } finally {
        CSSStyleSheet.prototype.replaceSync = originalReplaceSync
    }
}

const readFlattenedRules = (css: string) => {
    const sheet = new CSSStyleSheet()
    sheet.replaceSync(css)
    flattenRuleColumns([sheet])
    return Array.from(sheet.cssRules, (rule) => rule.cssText).join('')
}

describe('measureStyleCost', () => {
    it.each([
        ['형제 선택자', Array(1_000).fill('.x~b').join() + '{color:red}'],
        [':has()', Array(300).fill('b:has(~b~b~i)').join() + '{color:red}'],
        [':nth-child(of)', Array(100).fill('b:nth-child(2n of .x)').join() + '{color:red}'],
        ['선택자와 선언의 곱', Array(3_300).fill('*').join() + `{${Array.from({ length: 100 }, (_, index) => `--p${index}:red;`).join('')}}`],
    ])('작아도 계산이 무거운 스타일은 규칙이 많은 뉴스레터보다 비싸다: %s', (_, css) => {
        expect(measureStyleCost(withElements(css, 3_000))).toBeGreaterThan(NEWSLETTER_COST * 5)
    })

    it('깊은 요소를 거슬러 찾는 후손 선택자는 규칙이 많은 뉴스레터보다 비싸다', () => {
        const html = `<style>${Array(5_000).fill('q b').join()}{color:red}</style><q>${'<i>'.repeat(480)}${'<b>a</b>'.repeat(3_000)}`
        expect(measureStyleCost(html)).toBeGreaterThan(NEWSLETTER_COST * 5)
    })

    it.each(['&&', '& &', '& &, & *'])('중첩 규칙은 단계마다 곱으로 비싸진다: %s', (selectorText) => {
        expect(measureFakeRules(buildNestedRules(selectorText, NESTING_DEPTH), 5)).toBeGreaterThan(NEWSLETTER_COST * 2)
    })

    it('부모를 한 번만 가리키는 중첩 규칙은 단계만큼만 비싸진다', () => {
        expect(measureFakeRules(buildNestedRules('& .b', NESTING_DEPTH), 5)).toBeLessThan(NEWSLETTER_COST / 1_000)
    })

    it('탭이 많은 소식지의 형제 선택자는 앞쪽 형제만큼만 센다', () => {
        const rules = Array.from({ length: 30 }, (_, index) => `#t${index}:checked ~ .panels .p${index}{display:block}`).join('')
        const panel = `<div class="panel">${'<table><tr><td><p>a</p></td></tr></table>'.repeat(12)}</div>`
        const html = `<style>${rules}</style>${'<input type="radio">'.repeat(30)}<div class="panels">${panel.repeat(30)}</div>`
        expect(measureStyleCost(html)).toBeLessThan(NEWSLETTER_COST)
    })

    it('문자열과 이스케이프, 속성 선택자의 ~ 와 & 는 세지 않는다', () => {
        const [quoted] = buildNestedRules('[class~="a"], [title="~ :has( && \\" ~"], .a\\~b\\&', 1)
        const [plain] = buildNestedRules('a, b, c', 1)
        expect(measureFakeRules([quoted], 100)).toBe(measureFakeRules([plain], 100))
    })

    it('인라인 다단은 겹칠 때만 그리지 않게 한다', () => {
        const column = '<div style="column-count:2">'
        expect(measureStyleCost(`${column}a</div>${column}b</div>`)).toBe(0)
        expect(measureStyleCost(`${column}<p>${column}a`)).toBe(Infinity)
        expect(measureStyleCost(`${column}<p style="column-count:auto">a`)).toBe(0)
    })
})

describe('flattenRuleColumns', () => {
    it('규칙의 다단을 @media 안까지 지우고 나머지 선언은 남긴다', () => {
        const css = readFlattenedRules('.a{column-count:2;color:red}@media all{.b{column-width:10px;color:blue}}')
        expect(css).not.toContain('column')
        expect(css).toContain('color: red')
        expect(css).toContain('color: blue')
    })

    it('all 로 다단을 물려받지 못하게 한다', () => {
        expect(readFlattenedRules('.a{all:inherit}')).toContain('column-count: auto')
    })
})
