import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test'
import { parseSessionOrNull } from '@entities/auth/session.schema'

const USER = { id: 'user-1', name: '홍길동', email: 'hong@example.com', image: null, role: 'admin' }

let logError: ReturnType<typeof spyOn<Console, 'error'>>

beforeEach(() => {
    logError = spyOn(console, 'error').mockImplementation(() => undefined)
})

afterEach(() => logError.mockRestore())

describe('parseSessionOrNull', () => {
    test('사용자만 남기고 세션 토큰 같은 나머지는 버린다', () => {
        const response = { session: { id: 'session-1', token: 'secret' }, user: { ...USER, emailVerified: true }, permissions: {} }

        expect(parseSessionOrNull(response)).toEqual({ user: USER, permissions: {} })
    })

    test('이미지와 역할은 없어도 된다', () => {
        const { id, name, email } = USER

        expect(parseSessionOrNull({ user: { id, name, email } })).toEqual({ user: { id, name, email }, permissions: {} })
    })

    test('시간대와 권한을 남기고 시간대가 글자가 아니어도 로그인을 유지한다', () => {
        const permissions = { user: ['list', 'ban'] }

        expect(parseSessionOrNull({ user: USER, timezone: 'Asia/Tokyo', permissions })).toEqual({ user: USER, timezone: 'Asia/Tokyo', permissions })
        expect(parseSessionOrNull({ user: USER, timezone: null })).toEqual({ user: USER, permissions: {} })
    })

    test('로그인하지 않은 응답은 기록 없이 null 이다', () => {
        expect(parseSessionOrNull(null)).toBeNull()
        expect(logError).not.toHaveBeenCalled()
    })

    test('모양이 다르면 null 이고 이름과 이메일 없이 이유를 남긴다', () => {
        expect(parseSessionOrNull({ user: { ...USER, id: 1 } })).toBeNull()

        const logged = logError.mock.calls.flat().join('\n')
        expect(logged).toContain('user.id')
        expect(logged).not.toContain(USER.name)
        expect(logged).not.toContain(USER.email)
    })

    test.each([undefined, '<html></html>', {}, { user: null }])('%p 는 로그인으로 다루지 않는다', (value) => {
        expect(parseSessionOrNull(value)).toBeNull()
        expect(logError).toHaveBeenCalledTimes(1)
    })
})
