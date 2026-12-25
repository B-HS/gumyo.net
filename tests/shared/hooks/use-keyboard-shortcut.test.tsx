import { describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, renderHook } from '@testing-library/react'
import { useKeyboardShortcut } from '@shared/hooks/use-keyboard-shortcut'

const EDITABLE_ID = 'editable'

const press = (target: Element | Window, init: KeyboardEventInit) => !fireEvent.keyDown(target, init)

describe('useKeyboardShortcut', () => {
    test('등록한 키만 실행하고 나머지는 브라우저에 맡긴다', () => {
        const [onDelete, onRename] = [mock(), mock()]
        renderHook(() =>
            useKeyboardShortcut([
                { key: 'Delete', onTrigger: onDelete },
                { key: 'F2', onTrigger: onRename },
            ]),
        )

        expect(press(window, { key: 'Enter' })).toBe(false)
        expect(press(window, { key: 'Delete', shiftKey: true })).toBe(false)
        expect(onDelete).not.toHaveBeenCalled()

        expect(press(window, { key: 'Delete' })).toBe(true)
        expect(onDelete).toHaveBeenCalledTimes(1)
        expect(onRename).not.toHaveBeenCalled()
    })

    test('Shift 를 더한 단축키를 따로 등록할 수 있다', () => {
        const [onUndo, onRedo] = [mock(), mock()]
        renderHook(() =>
            useKeyboardShortcut([
                { key: 'z', hasModifier: true, onTrigger: onUndo },
                { key: 'z', hasModifier: true, hasShift: true, onTrigger: onRedo },
            ]),
        )

        press(window, { key: 'Z', ctrlKey: true, shiftKey: true })
        expect([onUndo.mock.calls.length, onRedo.mock.calls.length]).toEqual([0, 1])

        press(window, { key: 'z', ctrlKey: true })
        expect([onUndo.mock.calls.length, onRedo.mock.calls.length]).toEqual([1, 1])
    })

    test('한글 입력 상태에서는 글쇠의 자리로 찾는다', () => {
        const onTrigger = mock()
        renderHook(() => useKeyboardShortcut([{ key: 'd', onTrigger }]))

        press(window, { key: 'ㄴ', code: 'KeyS' })
        press(window, { key: 'e', code: 'KeyD' })
        expect(onTrigger).not.toHaveBeenCalled()

        press(window, { key: 'ㅇ', code: 'KeyD' })
        expect(onTrigger).toHaveBeenCalledTimes(1)
    })

    test('목록이 바뀌면 최신 함수를 부르고 화면을 떠나면 부르지 않는다', () => {
        const [onFirst, onLatest] = [mock(), mock()]
        const { rerender, unmount } = renderHook((onTrigger: () => void) => useKeyboardShortcut([{ key: 'd', onTrigger }]), {
            initialProps: onFirst,
        })
        rerender(onLatest)

        press(window, { key: 'd' })
        unmount()
        press(window, { key: 'd' })

        expect(onFirst).not.toHaveBeenCalled()
        expect(onLatest).toHaveBeenCalledTimes(1)
    })

    test('자동 완성이 보내는 key 없는 이벤트는 무시한다', () => {
        const onError = mock((event: Event) => event.preventDefault())
        window.addEventListener('error', onError)
        renderHook(() => useKeyboardShortcut([{ key: 'd', onTrigger: mock() }]))

        expect(() => window.dispatchEvent(new Event('keydown'))).not.toThrow()
        window.removeEventListener('error', onError)

        expect(onError).not.toHaveBeenCalled()
    })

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

    test.each(['dialog', 'alertdialog', 'menu'])('%s 안에서는 isIgnoredInOverlay 를 켠 것만 무시한다', (role) => {
        const [onDelete, onTheme] = [mock(), mock()]
        const { getByRole } = render(
            <div role={role}>
                <button />
            </div>,
        )
        renderHook(() =>
            useKeyboardShortcut([
                { key: 'Delete', isIgnoredInOverlay: true, onTrigger: onDelete },
                { key: 'd', onTrigger: onTheme },
            ]),
        )
        press(getByRole('button'), { key: 'Delete' })
        press(getByRole('button'), { key: 'd' })
        expect([onDelete.mock.calls.length, onTheme.mock.calls.length]).toEqual([0, 1])

        press(window, { key: 'Delete' })
        expect(onDelete).toHaveBeenCalledTimes(1)
    })

    test('다른 코드가 이미 처리한 키는 무시한다', () => {
        const onTrigger = mock()
        const { getByRole } = render(<button onKeyDown={(event) => event.preventDefault()} />)
        renderHook(() => useKeyboardShortcut([{ key: 'd', onTrigger }]))

        press(getByRole('button'), { key: 'd' })

        expect(onTrigger).not.toHaveBeenCalled()
    })
})
