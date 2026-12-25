import { describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, renderHook } from '@testing-library/react'
import { useKeyboardShortcut } from '@shared/hooks/use-keyboard-shortcut'

const EDITABLE_ID = 'editable'

const press = (target: Element | Window, init: KeyboardEventInit) => !fireEvent.keyDown(target, init)

describe('useKeyboardShortcut', () => {
    test('조합키까지 같을 때만 실행하고 브라우저의 동작을 막는다', () => {
        const onTrigger = mock()
        renderHook(() => useKeyboardShortcut([{ key: 's', hasModifier: true, onTrigger }]))

        expect(press(window, { key: 's' })).toBe(false)
        expect(press(window, { key: 's', ctrlKey: true, shiftKey: true })).toBe(false)
        expect(press(window, { key: 's', ctrlKey: true, altKey: true })).toBe(false)
        expect(onTrigger).not.toHaveBeenCalled()

        expect(press(window, { key: 'S', ctrlKey: true })).toBe(true)
        expect(press(window, { key: 's', metaKey: true })).toBe(true)
        expect(onTrigger).toHaveBeenCalledTimes(2)
    })

    test('누르고 있으면 반복을 허용한 것만 다시 실행한다', () => {
        const [onSave, onUndo] = [mock(), mock()]
        renderHook(() =>
            useKeyboardShortcut([
                { key: 's', onTrigger: onSave },
                { key: 'z', isRepeatable: true, onTrigger: onUndo },
            ]),
        )

        expect(press(window, { key: 's', repeat: true })).toBe(true)
        press(window, { key: 'z', repeat: true })

        expect(onSave).not.toHaveBeenCalled()
        expect(onUndo).toHaveBeenCalledTimes(1)
    })

    test.each([
        { name: 'input', element: <input data-testid={EDITABLE_ID} /> },
        { name: 'textarea', element: <textarea data-testid={EDITABLE_ID} /> },
        { name: 'select', element: <select data-testid={EDITABLE_ID} /> },
        { name: 'contentEditable', element: <div contentEditable data-testid={EDITABLE_ID} /> },
        {
            name: 'CodeMirror 편집기',
            element: (
                <div className='cm-editor'>
                    <span data-testid={EDITABLE_ID} />
                </div>
            ),
        },
    ])('$name 에서는 허용한 것만 실행한다', ({ element }) => {
        const [onTheme, onSave] = [mock(), mock()]
        const { getByTestId } = render(element)
        renderHook(() =>
            useKeyboardShortcut([
                { key: 'd', onTrigger: onTheme },
                { key: 's', isAllowedInEditable: true, onTrigger: onSave },
            ]),
        )

        press(getByTestId(EDITABLE_ID), { key: 'd' })
        press(getByTestId(EDITABLE_ID), { key: 's' })

        expect(onTheme).not.toHaveBeenCalled()
        expect(onSave).toHaveBeenCalledTimes(1)
    })

    test('다른 코드가 이미 처리한 키는 무시한다', () => {
        const onTrigger = mock()
        const { getByRole } = render(<button onKeyDown={(event) => event.preventDefault()} />)
        renderHook(() => useKeyboardShortcut([{ key: 'd', onTrigger }]))

        press(getByRole('button'), { key: 'd' })

        expect(onTrigger).not.toHaveBeenCalled()
    })
})
