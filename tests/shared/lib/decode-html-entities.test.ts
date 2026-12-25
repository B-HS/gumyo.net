import { describe, expect, test } from 'bun:test'
import { decodeHtmlEntities } from '@shared/lib/decode-html-entities'

describe('decodeHtmlEntities', () => {
    test('이름, 10진수, 16진수 참조를 푼다', () => {
        expect(decodeHtmlEntities('&lt;b&gt; &amp; &quot;a&quot; &apos;b&apos;&nbsp;c')).toBe('<b> & "a" \'b\' c')
        expect(decodeHtmlEntities('&#39;&#x27;&#X41;&#128512;&#x1F600;')).toBe("''A😀😀")
    })

    test('한 번만 푼다', () => {
        expect(decodeHtmlEntities('&amp;#65;')).toBe('&#65;')
        expect(decodeHtmlEntities('&amp;#39;')).toBe('&#39;')
        expect(decodeHtmlEntities('&amp;amp;lt;')).toBe('&amp;lt;')
        expect(decodeHtmlEntities('&#38;lt;')).toBe('&lt;')
    })

    test.each(['&#1114112;', '&#x110000;', '&#99999999999999999999;', '&#xD800;', '&#57343;', '&#0;'])(
        '글자가 될 수 없는 %s 는 그대로 둔다',
        (reference) => {
            expect(decodeHtmlEntities(`a${reference}b`)).toBe(`a${reference}b`)
        },
    )

    test.each(['&copy;', '&LT;', '&toString;', '&amp', '&#;', '&#x;', '&#xZZ;', 'a & b'])('모르는 %s 는 그대로 둔다', (text) => {
        expect(decodeHtmlEntities(text)).toBe(text)
    })
})
