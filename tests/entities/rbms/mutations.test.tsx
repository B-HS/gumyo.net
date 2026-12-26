import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient, type QueryKey } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import ja from '@shared/rbms/messages/ja.json'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, createErrorResponse } from '@tests/support/stub-hub'

mockNextIntl(ja, 'ja')

const { showSuccess, showError } = setUpFakeToast()
const { useArchiveAiGoal, useInterpretAiGoalPlan } = await import('@entities/rbms/ai-goal/ai-goal.query')
const { useCreateAiPracticeFolder } = await import('@entities/rbms/ai-recommend/ai-recommend.query')
const { useSetDanDisplay } = await import('@entities/rbms/dan/dan.query')
const { useCreateFolder, useDeleteFolder, useReplaceFolderItems } = await import('@entities/rbms/folder/folder.query')
const { useFolderErrorMessage } = await import('@entities/rbms/folder/use-folder-error-message')
const { useCreateAccount, useLinkAccount, useSetAccountPassword, useUnlinkAccount } = await import('@entities/rbms/account/account.query')

const FOLDER = { id: 'uf_1', name: '연습', description: '', is_public: false, position: 0, item_count: 0, updated_at: 1 }
const CHANGE = { added: 1, removed: 0, skipped: 0, item_count: 1, updated_at: 2 }
const requests: { method: string; url: string; body: unknown }[] = []
const originalFetch = globalThis.fetch

let queryClient: QueryClient
let answer: () => Response

const run = async <Input, Output>(useChange: () => { mutateAsync: (input: Input) => Promise<Output> }, input: Input) => {
    const { result } = renderHook(useChange, { wrapper: createQueryWrapper(queryClient) })
    return act(() => result.current.mutateAsync(input).catch((error: unknown) => error))
}
const isStale = (queryKey: QueryKey) => queryClient.getQueryState(queryKey)?.isInvalidated ?? null

beforeEach(() => {
    queryClient = new QueryClient()
    requests.length = 0
    answer = () => new Response(null, { status: 204 })
    globalThis.fetch = Object.assign(async (url: RequestInfo | URL, { method = 'GET', body }: RequestInit = {}) => {
        requests.push({ method, url: String(url), body: typeof body === 'string' ? JSON.parse(body) : undefined })
        return answer()
    }, originalFetch)
})

afterEach(() => {
    globalThis.fetch = originalFetch
    mock.restore()
})

describe('폴더', () => {
    test('저장할 때 읽은 시각과 이름을 함께 보내고 폴더를 모두 다시 읽는다', async () => {
        queryClient.setQueryData(RBMS_QUERY_KEY.FOLDER.LIST, [])
        answer = () => createDataResponse(CHANGE)
        await run(useReplaceFolderItems, { folderId: 'uf_1', items: [{ md5: 'a' }], baseUpdatedAt: 7, meta: { name: '새 이름' } })

        expect(requests).toEqual([
            { method: 'PUT', url: '/api/fe/me/folders/uf_1/items', body: { items: [{ md5: 'a' }], base_updated_at: 7, name: '새 이름' } },
        ])
        expect(isStale(RBMS_QUERY_KEY.FOLDER.LIST)).toBe(true)
    })

    test('지우면 그 폴더의 자료를 버린다', async () => {
        queryClient.setQueryData(RBMS_QUERY_KEY.FOLDER.DETAIL('uf_1'), FOLDER)
        queryClient.setQueryData(RBMS_QUERY_KEY.FOLDER.LIST, [FOLDER])
        await run(useDeleteFolder, 'uf_1')

        expect(requests).toEqual([{ method: 'DELETE', url: '/api/fe/me/folders/uf_1', body: undefined }])
        expect(queryClient.getQueryData(RBMS_QUERY_KEY.FOLDER.DETAIL('uf_1'))).toBeUndefined()
        expect(isStale(RBMS_QUERY_KEY.FOLDER.LIST)).toBe(true)
    })

    test('만들기의 실패는 폼이 보이므로 알리지 않는다', async () => {
        answer = () => createErrorResponse(409, 'IR_FOLDER_LIMIT_EXCEEDED', '서버의 문장')
        const failure = await run(useCreateFolder, { name: '연습', description: '' })

        expect(showError).not.toHaveBeenCalled()
        expect(useFolderErrorMessage()(failure)).toBe('上限を超えました。フォルダは50個、1フォルダにつき2,000曲、合計20,000曲まで保存できます。')
    })

    test('화면에 자리가 없는 실패는 화면의 언어로 알린다', async () => {
        answer = () => createErrorResponse(404, 'IR_FOLDER_NOT_FOUND', '폴더를 찾을 수 없습니다.')
        await run(useDeleteFolder, 'uf_1')

        expect(showError).toHaveBeenCalledWith(ja.server.error.IR_FOLDER_NOT_FOUND)
    })
})

describe('AI', () => {
    test('해석은 실패해도 사용량을 다시 읽고 알리지 않는다', async () => {
        queryClient.setQueryData(RBMS_QUERY_KEY.AI.USAGE, {})
        answer = () => createErrorResponse(429, 'AI_USAGE_LIMIT', '한도')
        await run(useInterpretAiGoalPlan, { goalId: 'aig_1' })

        expect(requests[0]).toEqual({ method: 'POST', url: '/api/fe/me/ai/goals/aig_1/plan', body: { goalId: 'aig_1' } })
        expect(isStale(RBMS_QUERY_KEY.AI.USAGE)).toBe(true)
        expect(showError).not.toHaveBeenCalled()
    })

    test('연습 폴더는 만들었는지 고쳤는지에 맞게 알린다', async () => {
        answer = () => createDataResponse({ outcome: 'updated', folder_id: 'uf_1', name: '練習', item_count: 3 })
        await run(useCreateAiPracticeFolder, { source: 'recommend', name_suffix: '練習', description: '', items: [] })

        expect(showSuccess).toHaveBeenCalledWith(ja.pages.ai.practiceFolder.updated.replace('{name}', '練習'))
    })

    test('목표를 접으면 계획은 다시 읽지 않고 낡은 것으로만 표시한다', async () => {
        queryClient.setQueryData([...RBMS_QUERY_KEY.AI.GOAL_PLAN, 'aig_1'], {})
        await run(useArchiveAiGoal, 'aig_1')

        expect(isStale([...RBMS_QUERY_KEY.AI.GOAL_PLAN, 'aig_1'])).toBe(true)
        expect(requests).toHaveLength(1)
    })
})

test('보이는 단위를 바꾸면 프로필과 순위도 다시 읽는다', async () => {
    const leaderboardKey = RBMS_QUERY_KEY.LEADERBOARD.PLAYERS({ page: 1 })
    queryClient.setQueryData(RBMS_QUERY_KEY.PLAYER.PROFILE('hong'), {})
    queryClient.setQueryData(leaderboardKey, {})
    answer = () => createDataResponse({ systems: [] })
    await run(() => useSetDanDisplay('hong'), { system: 'stella', mode: 'label', label: 'st3', assisted: true })

    expect(requests[0]).toMatchObject({
        method: 'PUT',
        url: '/api/fe/me/dans/display',
        body: { system: 'stella', mode: 'label', label: 'st3', assisted: true },
    })
    expect([RBMS_QUERY_KEY.PLAYER.PROFILE('hong'), leaderboardKey].map(isStale)).toEqual([true, true])
})

test('게임 계정을 이으면 세션도 다시 읽는다', async () => {
    queryClient.setQueryData(RBMS_QUERY_KEY.AUTH.SESSION, null)
    const session = { user: { id: 'user-1', name: '홍', email: null, image: null, role: 'user', loginId: null } }
    answer = () => (requests.length === 1 ? Response.json(session) : createDataResponse({ id: 'hong', name: '홍', linked_at: 1, has_password: true }))
    await run(() => useLinkAccount({ userId: 'user-1', mark: 'mark' }), { id: 'hong', password: '비밀번호' })

    expect(requests.map(({ method, url }) => [method, url])).toEqual([
        ['GET', '/api/auth/get-session'],
        ['POST', '/api/fe/account/link'],
    ])
    expect(isStale(RBMS_QUERY_KEY.AUTH.SESSION)).toBe(true)
})

describe('확인한 직후에 사람이 바뀌어 hub 가 거절하면', () => {
    const SHOWN = { userId: 'user-1', mark: 'mark' }
    const INPUT = { id: 'hong', password: '비밀번호여덟자', name: '홍' }

    test.each([
        ['잇기', async () => run(() => useLinkAccount(SHOWN), INPUT)],
        ['만들기', async () => run(() => useCreateAccount(SHOWN), INPUT)],
        ['비밀번호 바꾸기', async () => run(() => useSetAccountPassword(SHOWN), INPUT)],
        ['끊기', async () => run(() => useUnlinkAccount(SHOWN), undefined)],
    ])('%s 뒤에 세션을 다시 읽어 화면이 지금 사람을 따라간다', async (_name, change) => {
        const session = { user: { id: 'user-1', name: '홍', email: null, image: null, role: 'user', loginId: null } }
        answer = () => (requests.length === 1 ? Response.json(session) : createErrorResponse(409, 'VIEWER_CHANGED', 'x'))
        await change()

        expect(requests).toHaveLength(2)
        expect(isStale(RBMS_QUERY_KEY.AUTH.SESSION)).toBe(true)
        expect(showError.mock.calls).toEqual([[ja.server.error.VIEWER_CHANGED]])
    })
})
