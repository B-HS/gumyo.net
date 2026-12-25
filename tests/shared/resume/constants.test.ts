import { describe, expect, test } from 'bun:test'
import { FIXED_SIZE_CLASS, FLOATING_CLASS } from '@shared/resume/constants/floating-class'
import { RESUME_MESSAGES } from '@shared/resume/constants/messages'
import { isResumeLang, RESUME_LANGS, RESUME_LOCALE_BY_LANG } from '@shared/resume/constants/site'

describe('이력서 언어', () => {
    test('주소에 쓰는 세 언어만 받는다', () => {
        expect(RESUME_LANGS.every(isResumeLang)).toBe(true)
        expect(['ja', 'KO', '', 'toString', undefined, null].some(isResumeLang)).toBe(false)
    })

    test('화면 순서는 한국어, 일본어, 영어이고 빠진 언어가 없다', () => {
        expect(RESUME_LANGS).toEqual(['ko', 'jp', 'en'])
        expect(Object.keys(RESUME_LOCALE_BY_LANG).toSorted()).toEqual(RESUME_LANGS.toSorted())
    })

    test.each([...RESUME_LANGS])('%s 문구에 빈 값이 없다', (lang) => {
        expect(Object.values(RESUME_MESSAGES[lang]).filter((message) => message.trim() === '')).toEqual([])
    })
})

describe('크기를 고정하는 클래스', () => {
    test('떠 있는 요소만 인쇄에서 숨긴다', () => {
        expect(FLOATING_CLASS.split(' ')).toEqual([...FIXED_SIZE_CLASS.split(' '), 'print:hidden'])
        expect(FIXED_SIZE_CLASS).not.toContain('print:hidden')
    })
})
