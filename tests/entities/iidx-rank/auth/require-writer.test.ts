import { beforeEach, expect, mock, test } from 'bun:test'
import { FIXED_ENV, setFixedEnv } from '@tests/support/iidx-rank/fixed-env'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()
setFixedEnv()

type Session = { user: { id: string; role: string } }

const MEMBER: Session = { user: { id: 'user-1', role: 'user' } }
const ADMIN: Session = { user: { id: 'user-1', role: 'admin' } }
const getSession = mock<() => Promise<Session | null>>(async () => MEMBER)
mock.module('@entities/iidx-rank/auth/auth.server', () => ({ getSession }))

const { requireWriter } = await import('@entities/iidx-rank/auth/require-writer')
const { withSession } = await import('@entities/iidx-rank/auth/with-session.server')

const ORIGIN = FIXED_ENV.IIDX_BETTER_AUTH_URL
const createRequest = (headers: Record<string, string>) => new Request(`${ORIGIN}/api/records`, { method: 'PATCH', headers })
const readFailure = async (result: Awaited<ReturnType<typeof requireWriter>>) => {
    if (!('response' in result) || result.response === undefined) return null
    const body: { error: { code: string } } = await result.response.json()
    return [result.response.status, body.error.code]
}

beforeEach(() => {
    getSession.mockClear()
    getSession.mockResolvedValue(MEMBER)
})

test.each<Record<string, string>>([{}, { Origin: 'https://evil.example' }, { Origin: FIXED_ENV.IIDX_EXTENSION_ORIGINS }])(
    '출처가 %p 이면 세션을 읽지 않고 거절한다',
    async (headers) => {
        expect(await readFailure(await requireWriter(createRequest(headers)))).toEqual([403, 'ORIGIN_NOT_ALLOWED'])
        expect(getSession).not.toHaveBeenCalled()
    },
)

test('비로그인은 401 이다', async () => {
    getSession.mockResolvedValue(null)

    expect(await readFailure(await requireWriter(createRequest({ Origin: ORIGIN })))).toEqual([401, 'AUTH_REQUIRED'])
    expect((await withSession(async () => new Response())(createRequest({}), undefined)).status).toBe(401)
})

test('관리자만 하는 쓰기는 회원에게 403 이고 관리자는 통과한다', async () => {
    const request = createRequest({ Origin: ORIGIN })
    expect(await readFailure(await requireWriter(request, { shouldBeAdmin: true }))).toEqual([403, 'ADMIN_REQUIRED'])

    getSession.mockResolvedValue(ADMIN)
    expect(await readFailure(await requireWriter(request, { shouldBeAdmin: true }))).toBeNull()
})

test('다른 계정의 화면이 보낸 쓰기는 409 이고 같은 계정과 머리글이 없는 요청은 통과한다', async () => {
    const send = (headers: Record<string, string>) => requireWriter(createRequest({ Origin: ORIGIN, ...headers }))

    expect(await readFailure(await send({ 'X-Viewer-Id': 'user-2' }))).toEqual([409, 'VIEWER_CHANGED'])
    expect(await send({ 'X-Viewer-Id': 'user-1' })).toMatchObject({ session: MEMBER })
    expect(await send({})).toMatchObject({ session: MEMBER })
})

test('세션 조회의 실패는 그대로 던진다', async () => {
    const failure = new Error('database is down')
    getSession.mockRejectedValue(failure)

    await expect(requireWriter(createRequest({ Origin: ORIGIN }))).rejects.toBe(failure)
})
