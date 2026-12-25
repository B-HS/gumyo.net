import { describe, expect, test } from 'bun:test'
import { EMAIL_ADDRESS_PATTERN, extractEmailDomain, parseRecipientList } from '@shared/mail/lib/email'

describe('parseRecipientList', () => {
    test('쉼표, 세미콜론, 줄바꿈으로 나누고 표시 이름을 읽는다', () => {
        expect(parseRecipientList('a@example.com, 홍길동 <h@example.net>;\n"Kim, J" <kim@example.org>')).toEqual({
            valid: [
                { name: '', address: 'a@example.com' },
                { name: '홍길동', address: 'h@example.net' },
                { name: 'Kim, J', address: 'kim@example.org' },
            ],
            invalid: [],
        })
    })

    test('공백으로 나눈 조각이 모두 주소일 때만 나눈다', () => {
        expect(parseRecipientList('a@example.com c@example.net').valid).toHaveLength(2)
        expect(parseRecipientList('Kim a@example.com')).toEqual({ valid: [], invalid: ['Kim a@example.com'] })
    })

    test('서버가 거절할 주소를 거절한다', () => {
        expect(parseRecipientList('kim@example.com., x@example.c, ok@example.org')).toEqual({
            valid: [{ name: '', address: 'ok@example.org' }],
            invalid: ['kim@example.com.', 'x@example.c'],
        })
    })
})

describe('EMAIL_ADDRESS_PATTERN', () => {
    test('zod email() 의 기본 규칙과 같게 판단한다', () => {
        expect(EMAIL_ADDRESS_PATTERN.test('first.last+tag@sub.mail.example.com')).toBe(true)
        expect(EMAIL_ADDRESS_PATTERN.test('a..b@example.com')).toBe(false)
        expect(EMAIL_ADDRESS_PATTERN.test('a@-mail.example.com')).toBe(false)
        expect(EMAIL_ADDRESS_PATTERN.test('a@example')).toBe(false)
    })
})

describe('extractEmailDomain', () => {
    test.each([
        ['me@Example.COM', 'example.com'],
        ['example.com', null],
        ['me@', null],
        [null, null],
    ])('%p', (address, domain) => {
        expect(extractEmailDomain(address)).toBe(domain)
    })
})
