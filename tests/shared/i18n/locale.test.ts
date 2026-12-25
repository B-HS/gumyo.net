import { expect, test } from 'bun:test'
import { LOCALE_NAME, LOCALE_OPTIONS, LOCALES } from '@shared/i18n/locale'

test.each([...LOCALES])('%s 의 이름은 그 언어로 적은 이름이다', (locale) => {
    expect(new Intl.DisplayNames([locale], { type: 'language' }).of(locale)).toBe(LOCALE_NAME[locale])
})

test('언어 메뉴의 항목은 한국어, 일본어, 영어 순서이고 항목마다 lang 이 있다', () => {
    expect(LOCALE_OPTIONS).toEqual([
        { value: 'ko', label: '한국어', lang: 'ko' },
        { value: 'ja', label: '日本語', lang: 'ja' },
        { value: 'en', label: 'English', lang: 'en' },
    ])
})
