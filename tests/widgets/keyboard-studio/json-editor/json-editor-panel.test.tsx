import { EditorView } from '@uiw/react-codemirror'
import { expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { type FC, useState } from 'react'
import { parseKle } from '@entities/keyboard-studio/kle/parse'
import { setUpFakeToast } from '@tests/support/fake-toast'

const { showError } = setUpFakeToast()
const { JsonEditorPanel } = await import('@widgets/keyboard-studio/json-editor/json-editor-panel')

const KEYBOARD = parseKle([{ name: 'Alpha' }, ['Q', 'W']])
const TYPING_HOLD_MS = 1500
const LONG_ERROR = `Unexpected token at ${'position '.repeat(30)}end`

test('편집기를 이름으로 찾고 배열의 이름, 키 수, 크기를 보인다', () => {
    const { container } = render(<JsonEditorPanel value='["Q","W"]' onChange={mock()} keyboard={KEYBOARD} error={null} />)

    expect(screen.getByRole('textbox', { name: 'Layout JSON' }).textContent).toBe('["Q","W"]')
    expect(container.querySelector('[data-slot=status-bar]')?.textContent).toBe('Alpha2 keys2.00 × 1.00 u')
    expect(screen.getByRole('status').textContent).toBe('')
})

test('오류를 상태로 알리고 누르면 전체 문구를 보인다', () => {
    render(<JsonEditorPanel value='[' onChange={mock()} keyboard={KEYBOARD} error={LONG_ERROR} />)

    const status = screen.getByRole('status')
    expect(status.textContent).toBe(LONG_ERROR)
    expect(status.querySelector('[title]')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: LONG_ERROR }))
    expect(screen.getByRole('dialog', { name: 'Layout error' }).textContent).toBe(LONG_ERROR)
})

test('Format 은 배열을 정리하고 틀린 글은 그대로 두고 알린다', () => {
    const handleChange = mock()
    const { rerender } = render(<JsonEditorPanel value='["Q"],["W"]' onChange={handleChange} keyboard={KEYBOARD} error={null} />)

    fireEvent.click(screen.getByRole('button', { name: 'Format' }))
    expect(handleChange.mock.calls).toEqual([['[\n    ["Q"],\n    ["W"]\n]']])

    rerender(<JsonEditorPanel value='[' onChange={handleChange} keyboard={KEYBOARD} error='Invalid' />)
    fireEvent.click(screen.getByRole('button', { name: 'Format' }))
    expect(handleChange).toHaveBeenCalledTimes(1)
    expect(showError.mock.calls).toEqual([['Cannot format invalid JSON']])
})

test('글을 친 직후의 Format 도 바로 반영하고 그 뒤에 친 글을 덮지 않는다', async () => {
    const EditorCase: FC = () => {
        const [value, setValue] = useState('["Q"],["W"]')
        return <JsonEditorPanel value={value} onChange={setValue} keyboard={KEYBOARD} error={null} />
    }
    render(<EditorCase />)
    const textbox = screen.getByRole('textbox', { name: 'Layout JSON' })
    const editor = EditorView.findFromDOM(textbox)
    const type = (text: string) => act(() => editor?.dispatch({ changes: { from: editor.state.doc.length, insert: text } }))
    const formatted = '[\n    ["Q"],\n    ["W"],\n    ["E"]\n]'

    type(',["E"]')
    fireEvent.click(screen.getByRole('button', { name: 'Format' }))
    expect(editor?.state.doc.toString()).toBe(formatted)

    type(' ')
    await act(() => Bun.sleep(TYPING_HOLD_MS))
    expect(editor?.state.doc.toString()).toBe(`${formatted} `)
})
