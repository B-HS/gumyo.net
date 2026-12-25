import { describe, expect, test } from 'bun:test'
import { USER_ROLE } from '@shared/constants/auth'
import { isAdminRole } from '@shared/lib/is-admin-role'

describe('isAdminRole', () => {
    test('관리자 역할이면 참이다', () => {
        expect(isAdminRole(USER_ROLE.ADMIN)).toBe(true)
    })

    test.each([USER_ROLE.USER, null, undefined, '', 'superuser', 'Admin', 'admin,user'])('%p 는 관리자가 아니다', (role) => {
        expect(isAdminRole(role)).toBe(false)
    })
})
