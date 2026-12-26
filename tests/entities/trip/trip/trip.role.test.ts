import { describe, expect, test } from 'bun:test'
import { canEdit, canManage } from '@entities/trip/trip/trip.role'

const ROLES = ['owner', 'editor', 'viewer', null] as const

describe('권한 판정', () => {
    test('canEdit 은 owner 와 editor 만 참이다', () => {
        expect(ROLES.map(canEdit)).toEqual([true, true, false, false])
    })

    test('canManage 는 owner 만 참이다', () => {
        expect(ROLES.map(canManage)).toEqual([true, false, false, false])
    })
})
