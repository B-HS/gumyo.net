import { beforeEach, expect, mock, spyOn, test } from 'bun:test'
import { FIXED_ENV, setFixedEnv } from '@tests/support/iidx-rank/fixed-env'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()
setFixedEnv()

const LIST = { users: [] }
const getSession = mock<() => Promise<{ user: { id: string } } | null>>(async () => null)
const getBlockList = mock(async () => LIST)
const blockUser = mock<(userId: string, handle: string) => Promise<object>>(async () => ({ ok: true, list: LIST }))
const unblockUser = mock(async () => ({ ok: true, list: LIST }))
mock.module('@entities/iidx-rank/auth/auth.server', () => ({ getSession }))
mock.module('@entities/iidx-rank/block/block.server', () => ({ getBlockList, blockUser, unblockUser }))

const { GET } = await import('@app/sites/iidx-rank/api/blocks/route')
const { PUT, DELETE } = await import('@app/sites/iidx-rank/api/blocks/[handle]/route')

const consoleError = spyOn(console, 'error').mockImplementation(() => {})
const ORIGIN = FIXED_ENV.IIDX_BETTER_AUTH_URL

const send = (route: typeof PUT, handle = 'target', headers: Record<string, string> = { Origin: ORIGIN }) =>
    route(new Request(`${ORIGIN}/api/blocks/${handle}`, { method: 'PUT', headers }), { params: Promise.resolve({ handle }) })
const readResult = async (response: Response) => {
    const body: { data?: unknown; error?: { code: string } } = await response.json()
    return [response.status, body.error?.code ?? body.data]
}

beforeEach(() => {
    getSession.mockResolvedValue({ user: { id: 'viewer' } })
    blockUser.mockClear()
    consoleError.mockClear()
})

test('차단, 해제, 조회는 새 목록을 준다', async () => {
    expect(await readResult(await send(PUT))).toEqual([200, LIST])
    expect(blockUser).toHaveBeenCalledWith('viewer', 'target')
    expect(await readResult(await send(DELETE))).toEqual([200, LIST])
    expect(unblockUser).toHaveBeenCalledWith('viewer', 'target')
    expect(await readResult(await GET())).toEqual([200, LIST])
    expect(getBlockList).toHaveBeenCalledWith('viewer')
})

test('다른 출처, 비로그인, 틀린 핸들은 쓰지 않고 거절한다', async () => {
    expect(await readResult(await send(PUT, 'target', { Origin: 'https://evil.example' }))).toEqual([403, 'ORIGIN_NOT_ALLOWED'])
    expect(await readResult(await send(PUT, 'A!'))).toEqual([400, 'VALIDATION_ERROR'])
    getSession.mockResolvedValue(null)
    expect(await readResult(await send(PUT))).toEqual([401, 'AUTH_REQUIRED'])
    expect(await readResult(await GET())).toEqual([401, 'AUTH_REQUIRED'])
    expect(blockUser).not.toHaveBeenCalled()
})

test.each([
    ['USER_NOT_FOUND', 404, 'USER_NOT_FOUND'],
    ['SELF_TARGET', 400, 'VALIDATION_ERROR'],
])('%s 는 %d 이다', async (reason, status, code) => {
    blockUser.mockResolvedValueOnce({ ok: false, reason })
    expect(await readResult(await send(PUT))).toEqual([status, code])
})

test('세션을 읽지 못하면 500 이고 이유를 한 번 기록한다', async () => {
    getSession.mockRejectedValue(new Error('database is down'))
    expect(await readResult(await GET())).toEqual([500, 'INTERNAL_ERROR'])
    expect(await readResult(await send(PUT))).toEqual([500, 'INTERNAL_ERROR'])
    expect(consoleError).toHaveBeenCalledTimes(2)
})
