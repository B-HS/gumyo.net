import { expect, test } from 'bun:test'
import { localizedFrom, withLangValue } from '@entities/web-resume/localized-text'

test('세 언어에 같은 글을 넣는다', () => {
    expect(localizedFrom('기술')).toEqual({ ko: '기술', en: '기술', jp: '기술' })
})

test('한 언어만 바꾸고 원래 값을 고치지 않는다', () => {
    const text = localizedFrom('기술')

    expect(withLangValue(text, 'jp', '技術')).toEqual({ ko: '기술', en: '기술', jp: '技術' })
    expect(text.jp).toBe('기술')
})
