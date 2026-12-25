import { describe, expect, mock, test } from 'bun:test'
import { act, renderHook } from '@testing-library/react'
import { useDayMemo } from '@features/trip/trip-viewer/use-day-memo'

type SaveMemo = (input: { dayId: string; content: string }) => Promise<void>

const DEBOUNCE_WAIT_MS = 550

const renderDayMemo = (onSave: SaveMemo, memos: Record<string, string> | undefined = { a: '저장된 메모' }) =>
    renderHook(({ activeDayId }) => useDayMemo({ activeDayId, memos, onSave }), { initialProps: { activeDayId: 'a' } })

describe('useDayMemo', () => {
    test('입력이 멈추면 마지막 글을 한 번 저장한다', async () => {
        const onSave = mock<SaveMemo>(async () => {})
        const { result } = renderDayMemo(onSave)
        expect(result.current.getMemo('a')).toEqual({ content: '저장된 메모', status: 'idle', isReady: true })

        act(() => result.current.handleMemoChange('a', '하나'))
        act(() => result.current.handleMemoChange('a', '하나 둘'))
        expect(result.current.getMemo('a').status).toBe('saving')
        expect(onSave).not.toHaveBeenCalled()

        await act(() => Bun.sleep(DEBOUNCE_WAIT_MS))
        expect(onSave.mock.calls).toEqual([[{ dayId: 'a', content: '하나 둘' }]])
        expect(result.current.getMemo('a')).toMatchObject({ content: '하나 둘', status: 'saved' })
    })

    test('화면을 떠나면 기다리지 않고 저장한다', () => {
        const onSave = mock<SaveMemo>(async () => {})
        const { result, unmount } = renderDayMemo(onSave)

        act(() => result.current.handleMemoChange('a', '떠나기 전'))
        unmount()
        expect(onSave.mock.calls).toEqual([[{ dayId: 'a', content: '떠나기 전' }]])
    })

    test('날짜를 옮기면 바로 저장하고, 실패한 글은 남겨 두었다가 다시 보낸다', async () => {
        const onSave = mock<SaveMemo>(async () => {})
        onSave.mockImplementationOnce(async () => {
            throw new Error('offline')
        })
        const { result, rerender } = renderDayMemo(onSave)

        act(() => result.current.handleMemoChange('a', '남을 글'))
        await act(async () => rerender({ activeDayId: 'b' }))
        expect(result.current.getMemo('a')).toMatchObject({ content: '남을 글', status: 'failed' })

        await act(async () => rerender({ activeDayId: 'a' }))
        expect(onSave).toHaveBeenCalledTimes(2)
        expect(result.current.getMemo('a')).toMatchObject({ content: '남을 글', status: 'saved' })
    })

    test('같은 날의 저장은 앞의 요청이 끝난 뒤에 보낸다', async () => {
        const first = Promise.withResolvers<void>()
        const onSave = mock<SaveMemo>(async () => {})
        onSave.mockImplementationOnce(() => first.promise)
        const { result, rerender } = renderDayMemo(onSave)

        act(() => result.current.handleMemoChange('a', '첫째'))
        await act(async () => rerender({ activeDayId: 'b' }))
        act(() => result.current.handleMemoChange('a', '둘째'))
        await act(async () => rerender({ activeDayId: 'a' }))
        expect(onSave).toHaveBeenCalledTimes(1)

        await act(async () => first.resolve())
        expect(onSave.mock.calls.map(([input]) => input.content)).toEqual(['첫째', '둘째'])
        expect(result.current.getMemo('a')).toMatchObject({ content: '둘째', status: 'saved' })
    })

    test('저장된 메모를 받기 전의 입력으로 덮어쓰지 않는다', () => {
        const onSave = mock<SaveMemo>(async () => {})
        const { result, unmount } = renderHook(() => useDayMemo({ activeDayId: 'a', memos: undefined, onSave }))

        act(() => result.current.handleMemoChange('a', '덮어쓰기'))
        unmount()
        expect(result.current.getMemo('a').isReady).toBe(false)
        expect(onSave).not.toHaveBeenCalled()
    })
})
