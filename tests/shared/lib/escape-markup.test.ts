import { describe, expect, test } from 'bun:test'
import { decodeHtmlEntities } from '@shared/lib/decode-html-entities'
import { escapeMarkup } from '@shared/lib/escape-markup'

describe('escapeMarkup', () => {
    test('다섯 글자를 바꾼다', () => {
        expect(escapeMarkup(`<a href="x">Tom & Jerry's</a>`)).toBe('&lt;a href=&quot;x&quot;&gt;Tom &amp; Jerry&#39;s&lt;/a&gt;')
    })

    test('한 번에 바꿔서 만든 글자를 다시 바꾸지 않는다', () => {
        expect(escapeMarkup('<')).toBe('&lt;')
        expect(escapeMarkup('&lt;')).toBe('&amp;lt;')
    })

    test('XML 로 읽으면 처음 글자로 돌아온다', () => {
        const text = `"R&D" <'메모'> &#39;`
        const parsed = new DOMParser().parseFromString(`<string>${escapeMarkup(text)}</string>`, 'application/xml')

        expect(parsed.documentElement.textContent).toBe(text)
        expect(decodeHtmlEntities(escapeMarkup(text))).toBe(text)
    })
})
