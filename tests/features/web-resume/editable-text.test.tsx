import { describe, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { EditableText } from '@features/web-resume/editable-text'
import { editText } from '@tests/support/edit-text'

const LABEL = '직함'

const renderText = (value: string) => {
    const onCommit = mock()
    render(<EditableText value={value} label={LABEL} onCommit={onCommit} />)
    return { onCommit, box: screen.getByRole('textbox', { name: LABEL }) }
}

describe('EditableText', () => {
    test('바뀐 값만 앞뒤 빈칸을 빼고 알린다', () => {
        const { onCommit } = renderText('개발자')

        editText(LABEL, '개발자')
        expect(onCommit).not.toHaveBeenCalled()

        editText(LABEL, '  디자이너 ')
        expect(onCommit.mock.calls).toEqual([['디자이너']])
    })

    test('빈칸만 더하면 알리지 않고 화면도 원래 글자로 돌린다', () => {
        const { onCommit, box } = renderText('개발자')
        editText(LABEL, ' 개발자  ')

        expect([box.textContent, onCommit.mock.calls.length]).toEqual(['개발자', 0])
    })

    test('저장된 값에 빈칸이 있어도 보기만 하면 알리지 않는다', () => {
        const { onCommit } = renderText('개발자 ')
        editText(LABEL, '개발자 ')

        expect(onCommit).not.toHaveBeenCalled()
    })

    test('값을 비울 수 있다', () => {
        const { onCommit } = renderText('개발자')
        editText(LABEL, '')

        expect(onCommit.mock.calls).toEqual([['']])
    })

    test('붙여 넣은 서식은 글자만 남긴다', () => {
        const { box } = renderText('개발자')
        act(() => {
            box.focus()
            box.innerHTML = '<b>화면</b> 개발자'
            box.blur()
        })

        expect(box.innerHTML).toBe('화면 개발자')
    })

    test('Enter 로 마치되 글자를 조합하는 중의 Enter 는 넘긴다', () => {
        const { box } = renderText('개발자')
        const isFocused = () => document.activeElement === box
        box.focus()

        expect(fireEvent.keyDown(box, { key: 'Enter', isComposing: true })).toBe(true)
        expect(fireEvent.keyDown(box, { key: 'Enter', keyCode: 229 })).toBe(true)
        expect(isFocused()).toBe(true)

        expect(fireEvent.keyDown(box, { key: 'Enter' })).toBe(false)
        expect(isFocused()).toBe(false)
    })

    test('초점이 있어도 인쇄에는 외곽선이 나오지 않는다', () => {
        const { box } = renderText('개발자')

        expect(box.classList.contains('print:outline-none!')).toBe(true)
    })
})
