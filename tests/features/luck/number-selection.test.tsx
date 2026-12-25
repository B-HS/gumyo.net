import { beforeEach, expect, test } from 'bun:test'
import { act, renderHook } from '@testing-library/react'
import { NumberSelectionProvider } from '@features/luck/number-selection/number-selection-provider'
import { useNumberSelection } from '@features/luck/number-selection/use-number-selection'
import { removeStoredValue } from '@shared/hooks/use-stored-value'

const KEY = 'luck:my-numbers'

const renderSelection = () => renderHook(useNumberSelection, { wrapper: NumberSelectionProvider }).result

const renderMine = () => {
    const selection = renderSelection()
    act(() => selection.current.setMode('mine'))
    return selection
}

beforeEach(() => removeStoredValue(KEY))

test('당첨번호 모드에서는 번호 하나를 켜고 끈다', () => {
    const selection = renderSelection()
    expect(selection.current).toMatchObject({ mode: 'winning', focusedNumber: null, myNumbers: [] })

    act(() => selection.current.toggleNumber(13))
    expect(selection.current.focusedNumber).toBe(13)
    act(() => selection.current.toggleNumber(14))
    expect(selection.current.focusedNumber).toBe(14)
    act(() => selection.current.toggleNumber(14))
    expect(selection.current.focusedNumber).toBeNull()
    expect(window.localStorage.getItem(KEY)).toBeNull()
})

test('내 번호 모드에서는 넣고 빼며 저장한다', () => {
    const selection = renderMine()

    act(() => {
        selection.current.toggleNumber(13)
        selection.current.toggleNumber(7)
    })
    expect(selection.current).toMatchObject({ focusedNumber: null, myNumbers: [13, 7] })
    expect(window.localStorage.getItem(KEY)).toBe('[13,7]')

    act(() => selection.current.toggleNumber(13))
    expect(selection.current.myNumbers).toEqual([7])
    expect(renderSelection().current.myNumbers).toEqual([7])
})

test('일곱 번째 번호는 넣지 않고 이미 넣은 번호는 뺄 수 있다', () => {
    window.localStorage.setItem(KEY, '[1,2,3,4,5,6]')
    const selection = renderMine()

    act(() => selection.current.toggleNumber(7))
    expect(selection.current.myNumbers).toEqual([1, 2, 3, 4, 5, 6])

    act(() => selection.current.toggleNumber(6))
    expect(selection.current.myNumbers).toEqual([1, 2, 3, 4, 5])
})

test.each(['{', '{}', '[0]', '[46]', '[1.5]', '["1"]', '[1,1]', '[1,2,3,4,5,6,7]'])('깨진 저장 값 %s 은 빈 목록이고 다시 고를 수 있다', (value) => {
    window.localStorage.setItem(KEY, value)
    const selection = renderMine()
    expect(selection.current.myNumbers).toEqual([])

    act(() => selection.current.toggleNumber(8))
    expect(selection.current.myNumbers).toEqual([8])
})

test('다른 탭에서 바꾼 번호를 따르고 그 위에 더한다', () => {
    const selection = renderMine()

    window.localStorage.setItem(KEY, '[3,4]')
    act(() => window.dispatchEvent(new StorageEvent('storage', { key: KEY })))
    expect(selection.current.myNumbers).toEqual([3, 4])

    act(() => selection.current.toggleNumber(5))
    expect(selection.current.myNumbers).toEqual([3, 4, 5])
})

test('당첨번호를 누르면 당첨번호 모드로 돌아와 그 번호를 켠다', () => {
    const selection = renderSelection()
    act(() => selection.current.selectWinningNumber(13))
    act(() => selection.current.setMode('mine'))

    act(() => selection.current.selectWinningNumber(13))
    expect(selection.current).toMatchObject({ mode: 'winning', focusedNumber: 13 })

    act(() => selection.current.selectWinningNumber(13))
    expect(selection.current).toMatchObject({ mode: 'winning', focusedNumber: null })
})

test('지우기는 지금 모드의 것만 지운다', () => {
    window.localStorage.setItem(KEY, '[1,2]')
    const selection = renderSelection()
    act(() => selection.current.toggleNumber(13))
    act(() => selection.current.setMode('mine'))

    act(() => selection.current.clear())
    expect(selection.current).toMatchObject({ focusedNumber: 13, myNumbers: [] })

    act(() => selection.current.toggleNumber(5))
    act(() => selection.current.setMode('winning'))
    act(() => selection.current.clear())
    expect(selection.current).toMatchObject({ focusedNumber: null, myNumbers: [5] })
})
