import { expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { JsonEditor } from '@features/gumyo/json-editor/json-editor.client'

const TEXT = '{\n  "name": {\n    "ko": 1\n  }\n}'

const getEditor = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'JSON' })

test('오류를 누르면 그 경로의 줄을 고른다', () => {
    render(<JsonEditor value={TEXT} issues={[{ path: 'name.ko', message: '글자 형식이어야 합니다.' }]} />)
    fireEvent.click(screen.getByRole('button', { name: /3번째 줄.*name\.ko.*글자 형식/ }))

    const editor = getEditor()
    expect([document.activeElement === editor, editor.value.slice(editor.selectionStart, editor.selectionEnd)]).toEqual([true, '    "ko": 1'])
    expect([editor.getAttribute('aria-invalid'), editor.getAttribute('aria-describedby')]).toEqual(['true', screen.getByRole('status').id])
})

test('고친 글을 알리고 Tab 을 막지 않는다', () => {
    const onChange = mock()
    render(<JsonEditor value={TEXT} onChange={onChange} />)
    fireEvent.change(getEditor(), { target: { value: '{}' } })

    expect(onChange).toHaveBeenCalledWith('{}')
    expect(fireEvent.keyDown(getEditor(), { key: 'Tab' })).toBe(true)
    expect(screen.queryByRole('status')).toBeNull()
})

test('읽기 전용이면 고칠 수 없다', () => {
    render(<JsonEditor value={TEXT} isReadOnly />)
    expect(getEditor().readOnly).toBe(true)
})
