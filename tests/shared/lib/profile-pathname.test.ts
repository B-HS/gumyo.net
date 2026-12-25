import { describe, expect, test } from 'bun:test'
import { getProfilePathname } from '@shared/lib/profile-pathname'

describe('getProfilePathname', () => {
    test('아이디를 한 번 인코딩한다', () => {
        expect(getProfilePathname('test_user.1')).toBe('/u/test_user.1')
        expect(getProfilePathname('a/b?c')).toBe('/u/a%2Fb%3Fc')
    })
})
