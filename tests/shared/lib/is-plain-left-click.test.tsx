import { describe, expect, mock, test } from 'bun:test'
import { fireEvent, render } from '@testing-library/react'
import { isPlainLeftClick } from '@shared/lib/is-plain-left-click'

const AUXILIARY_BUTTON = 1

const clickWith = (init: MouseEventInit) => {
    const onResult = mock()
    const { getByRole } = render(<a href='#target' onClick={(event) => onResult(isPlainLeftClick(event))} />)
    fireEvent.click(getByRole('link'), init)
    return onResult
}

describe('isPlainLeftClick', () => {
    test('수정 키 없는 왼쪽 클릭만 참이다', () => {
        expect(clickWith({})).toHaveBeenCalledWith(true)
    })

    test.each([{ metaKey: true }, { ctrlKey: true }, { shiftKey: true }, { altKey: true }, { button: AUXILIARY_BUTTON }])(
        '%p 는 브라우저의 동작에 맡긴다',
        (init) => {
            expect(clickWith(init)).toHaveBeenCalledWith(false)
        },
    )
})
