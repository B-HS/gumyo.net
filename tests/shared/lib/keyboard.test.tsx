import { describe, expect, mock, test } from 'bun:test'
import { fireEvent, render } from '@testing-library/react'
import { isConfirmEnter } from '@shared/lib/keyboard'

const ENTER_KEY_CODE = 13
const COMPOSITION_KEY_CODE = 229

const pressWith = (init: KeyboardEventInit) => {
    const onResult = mock()
    const { getByRole } = render(<input onKeyDown={(event) => onResult(isConfirmEnter(event))} />)
    fireEvent.keyDown(getByRole('textbox'), init)
    return onResult
}

describe('isConfirmEnter', () => {
    test('Enter 만 확정으로 본다', () => {
        expect(pressWith({ key: 'Enter', keyCode: ENTER_KEY_CODE })).toHaveBeenCalledWith(true)
    })

    test('Shift 확인은 부르는 쪽에 맡긴다', () => {
        expect(pressWith({ key: 'Enter', keyCode: ENTER_KEY_CODE, shiftKey: true })).toHaveBeenCalledWith(true)
    })

    test.each([
        ['다른 키', { key: 'a' }],
        ['조합 중인 Enter', { key: 'Enter', keyCode: ENTER_KEY_CODE, isComposing: true }],
        ['Safari 에서 조합을 끝내는 Enter', { key: 'Enter', keyCode: COMPOSITION_KEY_CODE, isComposing: false }],
    ])('%s 는 확정이 아니다', (_, init) => {
        expect(pressWith(init)).toHaveBeenCalledWith(false)
    })
})
