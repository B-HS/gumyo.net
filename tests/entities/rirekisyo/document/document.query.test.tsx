import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createJapaneseResumeContent } from '@tests/support/create-japanese-resume'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

const success = mock<(message: string) => void>()
const failure = mock<(message: string) => void>()
mock.module('sonner', () => ({ toast: { success, error: failure } }))

const { useCreateDocument, useDeleteDocument, useUpdateDocument } = await import('@entities/rirekisyo/document/document.query')

const LIST_KEY = ['viewer', 'japanese-resume', 'list']
const DETAIL_KEY = ['viewer', 'japanese-resume', 'detail', 7]

const createSaveInput = () => ({
    document: { type: 'resume' as const, title: '새 제목', isPublic: false, data: createJapaneseResumeContent() },
    changedSettings: ['title' as const],
})

const setUp = () => {
    const client = new QueryClient()
    client.setQueryData(LIST_KEY, [])
    client.setQueryData(DETAIL_KEY, {})
    const isStale = (key: readonly unknown[]) => client.getQueryState(key)?.isInvalidated
    return { wrapper: createQueryWrapper(client), isStale }
}

beforeEach(() => {
    success.mockClear()
    failure.mockClear()
})

afterEach(() => {
    mock.restore()
})

test('만들면 목록을 새로 읽게 하고 번호를 알린다', async () => {
    stubHub(() => createDataResponse({ id: 9 }))
    const { wrapper, isStale } = setUp()
    const onCreated = mock<(id: number) => void>()
    const { result } = renderHook(() => useCreateDocument({ onCreated }), { wrapper })

    await act(async () => result.current.mutateAsync({ type: 'resume', title: '시험', isPublic: false, data: createJapaneseResumeContent() }))

    expect(onCreated.mock.calls).toEqual([[9]])
    expect(isStale(LIST_KEY)).toBe(true)
    expect(success.mock.calls).toEqual([['作成しました']])
})

test('고치면 새 revision 을 돌려준다', async () => {
    stubHub(() => createDataResponse({ success: true, updatedAt: '2026-12-25T01:00:00.000Z', revision: '7.2' }))
    const { wrapper, isStale } = setUp()
    const { result } = renderHook(() => useUpdateDocument(7), { wrapper })

    const saved = await act(async () => result.current.mutateAsync({ ...createSaveInput(), revision: '7.1' }))

    expect(saved.revision).toBe('7.2')
    expect(isStale(DETAIL_KEY)).toBe(true)
    expect(success.mock.calls).toEqual([['更新しました']])
})

test('지우면 상세를 다시 읽지 않고 알린다', async () => {
    const calls = stubHub(() => createDataResponse({ success: true }))
    const { wrapper, isStale } = setUp()
    const onDeleted = mock<(id: number) => void>()
    const { result } = renderHook(() => useDeleteDocument({ onDeleted }), { wrapper })

    await act(async () => result.current.mutateAsync(7))

    expect(calls.map(({ method }) => method)).toEqual(['DELETE'])
    expect([isStale(LIST_KEY), isStale(DETAIL_KEY)]).toEqual([true, true])
    expect(onDeleted.mock.calls).toEqual([[7]])
    expect(success.mock.calls).toEqual([['削除しました']])
})

test.each([
    ['RESUME_CONFLICT', 409, '別の場所で先に更新されたため、保存できませんでした。最新の内容を確認してください。'],
    ['UNAUTHORIZED', 401, 'ログインの有効期限が切れました。もう一度ログインしてください。'],
    ['SOMETHING_ELSE', 500, '処理に失敗しました。時間をおいてもう一度お試しください。'],
])('실패 %s 는 hub 의 문장 대신 일본어로 알린다', async (code, status, message) => {
    stubHub(() => createErrorResponse(status, code, 'hub 의 문장'))
    const { wrapper, isStale } = setUp()
    const { result } = renderHook(() => useUpdateDocument(7), { wrapper })

    await act(async () => {
        await result.current.mutateAsync(createSaveInput()).catch(() => undefined)
    })

    expect(failure.mock.calls).toEqual([[message]])
    expect(isStale(DETAIL_KEY)).toBe(false)
})
