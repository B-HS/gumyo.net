import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { ApiError } from '@shared/api/api-error'

const USER = { id: 'user-1', name: '홍길동', email: 'hong@example.com', image: null, role: 'editor' }
const EDITOR = { user: USER, timezone: 'Asia/Seoul', permissions: { dashboard: ['read'] } }
const VISITOR = { user: USER, permissions: {} }

const readHubSession = mock<() => Promise<unknown>>()
let requestHeaders = new Headers()

mock.module('@entities/auth/session.server', () => ({ readHubSession }))
mock.module('next/headers', () => ({ headers: async () => requestHeaders }))

const { requireConsoleViewer } = await import('@entities/gumyo/console-viewer/console-viewer.server')

const redirectTo = (href: string) => ({ digest: expect.stringMatching(new RegExp(`^NEXT_REDIRECT;\\w+;${RegExp.escape(href)};307;$`)) })

beforeEach(() => {
    requestHeaders = new Headers({ 'x-request-path': '/admin/users?page=2' })
})

describe('requireConsoleViewer', () => {
    test('권한과 시간대까지 준다', async () => {
        readHubSession.mockResolvedValueOnce(EDITOR)

        expect(await requireConsoleViewer({ section: 'admin' })).toEqual(EDITOR)
    })

    test('세션이 없으면 쿼리까지 든 주소를 가지고 로그인으로 간다', async () => {
        readHubSession.mockResolvedValueOnce(null)

        await expect(requireConsoleViewer({ section: 'admin' })).rejects.toMatchObject(redirectTo('/admin/login?next=%2Fadmin%2Fusers%3Fpage%3D2'))
    })

    test('현황 권한이 없으면 관리 화면만 로그인으로 간다', async () => {
        readHubSession.mockResolvedValue(VISITOR)

        await expect(requireConsoleViewer({ section: 'admin' })).rejects.toMatchObject(redirectTo('/admin/login?next=%2Fadmin%2Fusers%3Fpage%3D2'))
        expect(await requireConsoleViewer({ section: 'manage' })).toEqual(VISITOR)
    })

    test('주소 머리글이 없으면 구역의 현황으로 돌아온다', async () => {
        requestHeaders = new Headers()
        readHubSession.mockResolvedValueOnce(null)

        await expect(requireConsoleViewer({ section: 'manage' })).rejects.toMatchObject(redirectTo('/manage/login'))
    })

    test('세션을 읽지 못하면 로그인으로 보내지 않고 오류를 던진다', async () => {
        const failure = new ApiError('NETWORK')
        readHubSession.mockRejectedValueOnce(failure)

        await expect(requireConsoleViewer({ section: 'admin' })).rejects.toBe(failure)
    })
})
