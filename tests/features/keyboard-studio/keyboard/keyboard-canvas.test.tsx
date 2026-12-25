import { describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import type { KleKey } from '@entities/keyboard-studio/kle/types'
import { KeyboardCanvas } from '@features/keyboard-studio/keyboard/keyboard-canvas'
import { KEY_UNIT_PX } from '@features/keyboard-studio/keyboard/keycap-size.constant'
import { makeKey, makeKeyboard } from '@tests/support/keyboard-studio/keyboard'

const POINTER_ID = 1
const KEY_A = makeKey({ labels: ['A'] })
const KEY_B = makeKey({ labels: ['B'], x: 1 })
const KEY_C = makeKey({ labels: ['C'], x: 2 })
const KEYS = [KEY_A, KEY_B, KEY_C]

const toPointer = (x: number, y: number, init: PointerEventInit = {}) => ({
    pointerId: POINTER_ID,
    button: 0,
    clientX: x * KEY_UNIT_PX,
    clientY: y * KEY_UNIT_PX,
    ...init,
})

const setup = (initialSelection: number[] = []) => {
    const store = { keys: KEYS, selection: initialSelection }
    const handlers = {
        onSelectionChange: mock((indices: number[]) => {
            store.selection = indices
        }),
        onMoveSelection: mock(),
        onResizeSelection: mock(),
        onDeleteSelection: mock(),
        onAddKey: mock(),
        onCopySelection: mock(),
        onCutSelection: mock(),
        onPaste: mock(),
    }
    const setKeys = (keys: KleKey[]) => {
        store.keys = keys
    }
    const createCanvas = (resetViewToken: number) => (
        <>
            <input aria-label='Y' onBlur={() => setKeys([KEY_B, KEY_C, KEY_A])} />
            <KeyboardCanvas
                {...handlers}
                keyboard={makeKeyboard(KEYS)}
                selectedIndices={initialSelection}
                resetViewToken={resetViewToken}
                getKeys={() => store.keys}
                getSelection={() => store.selection}
            />
        </>
    )
    const { rerender } = render(createCanvas(0))
    const canvas = screen.getByRole('application', { name: 'Keyboard layout' })

    return { canvas, store, handlers, resetView: () => rerender(createCanvas(1)) }
}

describe('KeyboardCanvas', () => {
    test('selects the pressed key when leaving an input reorders the keys', () => {
        const { canvas, store } = setup([0])
        screen.getByLabelText('Y').focus()

        fireEvent.pointerDown(canvas, toPointer(1.5, 0.5))
        fireEvent.pointerUp(canvas, toPointer(1.5, 0.5))

        expect(store.selection.map((index) => store.keys[index])).toEqual([KEY_B])
    })

    test('moves the selection by quarter units when a drag ends', () => {
        const { canvas, handlers } = setup()

        fireEvent.pointerDown(canvas, toPointer(0.5, 0.5))
        fireEvent.pointerMove(canvas, toPointer(1.05, 0.8))
        fireEvent.pointerUp(canvas, toPointer(1.05, 0.8))

        expect(handlers.onMoveSelection.mock.calls).toEqual([[0.5, 0.25]])
    })

    test('drops the preview without moving when the system cancels a drag', () => {
        const { canvas, handlers } = setup()

        fireEvent.pointerDown(canvas, toPointer(0.5, 0.5))
        fireEvent.pointerMove(canvas, toPointer(1.5, 0.5))
        expect(canvas.querySelector('g[transform^="translate(54"]')).not.toBeNull()
        fireEvent.pointerCancel(canvas, toPointer(1.5, 0.5))

        expect(canvas.querySelector('g[transform^="translate(54"]')).toBeNull()
        expect(handlers.onMoveSelection).not.toHaveBeenCalled()
    })

    test('adds and removes keys with modifiers and by dragging a rectangle', () => {
        const { canvas, store } = setup([0])
        const press = (x: number, init: PointerEventInit) => {
            fireEvent.pointerDown(canvas, toPointer(x, 0.5, init))
            fireEvent.pointerUp(canvas, toPointer(x, 0.5, init))
        }

        press(2.5, { shiftKey: true })
        expect(store.selection).toEqual([0, 2])
        press(0.5, { metaKey: true })
        expect(store.selection).toEqual([2])

        fireEvent.pointerDown(canvas, toPointer(-0.5, 1.5))
        fireEvent.pointerMove(canvas, toPointer(1.5, 0.5))
        fireEvent.pointerUp(canvas, toPointer(1.5, 0.5))
        expect(store.selection).toEqual([0, 1])

        press(5, {})
        expect(store.selection).toEqual([])
    })

    test('handles the keyboard shortcuts', () => {
        const { canvas, store, handlers } = setup([2])

        fireEvent.keyDown(canvas, { key: 'ArrowLeft' })
        fireEvent.keyDown(canvas, { key: 'ArrowDown', metaKey: true })
        fireEvent.keyDown(canvas, { key: 'ArrowRight', shiftKey: true })
        expect(handlers.onMoveSelection.mock.calls).toEqual([
            [-0.25, 0],
            [0, 1],
        ])
        expect(handlers.onResizeSelection.mock.calls).toEqual([[0.25, 0]])

        fireEvent.keyDown(canvas, { key: ']', metaKey: true })
        expect(store.selection).toEqual([0])
        fireEvent.keyDown(canvas, { key: '[', metaKey: true })
        expect(store.selection).toEqual([2])
        fireEvent.keyDown(canvas, { key: 'a', metaKey: true })
        expect(store.selection).toEqual([0, 1, 2])
        fireEvent.keyDown(canvas, { key: 'Escape' })
        expect(store.selection).toEqual([])
    })

    test('returns to the first zoom when the reset token changes', () => {
        const { canvas, resetView } = setup()
        const readView = () => canvas.firstElementChild?.getAttribute('transform')

        fireEvent.wheel(canvas, { deltaY: -1 })
        expect(readView()).toContain('scale(1.1)')
        resetView()
        expect(readView()).toBe('translate(0 0) scale(1)')
    })
})
