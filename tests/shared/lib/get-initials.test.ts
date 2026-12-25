import { describe, expect, test } from 'bun:test'
import { getInitials } from '@shared/lib/get-initials'

describe('getInitials', () => {
    test.each([
        ['tester', 'T'],
        ['test user', 'TU'],
        ['  test   user\tname ', 'TU'],
        ['홍길동', '홍'],
        ['山田 太郎', '山太'],
        ['😀 user', '😀U'],
        ['', ''],
        ['   ', ''],
    ])('%p 의 머리글자는 %p 다', (name, initials) => {
        expect(getInitials(name)).toBe(initials)
    })
})
