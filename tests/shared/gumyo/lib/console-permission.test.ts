import { expect, test } from 'bun:test'
import { hasPermission } from '@shared/gumyo/lib/console-permission'

test('자원과 동작이 모두 맞을 때만 허락한다', () => {
    const permissions = { 'post': ['read', 'write'], 'api-token': ['read'], 'user': ['set-role'] }

    expect(hasPermission(permissions, 'post:write')).toBe(true)
    expect(hasPermission(permissions, 'api-token:read')).toBe(true)
    expect(hasPermission(permissions, 'user:set-role')).toBe(true)
    expect(hasPermission(permissions, 'post:delete')).toBe(false)
    expect(hasPermission(permissions, 'comment:read')).toBe(false)
    expect(hasPermission({}, 'dashboard:read')).toBe(false)
})
