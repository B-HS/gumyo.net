import { describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { type FC, useState } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createStudioDocument, editKeys, type KeysEdit, selectKeys } from '@entities/keyboard-studio/kle/studio-document'
import { LayoutPanel } from '@widgets/keyboard-studio/layout-panel/layout-panel'

const LAYOUT = '[["A","B","C"]]'
const PREVIEW_COLOR = '#ff0000'

const setup = (selection: number[]) => {
    const store = { document: selectKeys(createStudioDocument(LAYOUT), selection) }
    const onDeleteSelection = mock()
    const Harness: FC = () => {
        const [document, setDocument] = useState(store.document)
        const update = (next: typeof document) => {
            store.document = next
            setDocument(next)
        }
        if (!document.keyboard) return null

        return (
            <TooltipProvider>
                <LayoutPanel
                    keyboard={document.keyboard}
                    selectedIndices={document.selectedIndices}
                    resetViewToken={document.viewResetToken}
                    canUndo={document.undoStack.length > 0}
                    canRedo={false}
                    getKeys={() => store.document.keyboard?.keys ?? []}
                    getSelection={() => store.document.selectedIndices}
                    onSelectionChange={(indices) => update(selectKeys(store.document, indices))}
                    onEditKeys={(edit: KeysEdit) => update(editKeys(store.document, edit).document)}
                    onMoveSelection={mock()}
                    onResizeSelection={mock()}
                    onDeleteSelection={onDeleteSelection}
                    onAddKey={mock()}
                    onDuplicate={mock()}
                    onCopySelection={mock()}
                    onCutSelection={mock()}
                    onPaste={mock()}
                    onUndo={mock()}
                    onRedo={mock()}
                />
            </TooltipProvider>
        )
    }
    render(<Harness />)
    return { store, onDeleteSelection, canvas: screen.getByRole('application') }
}

const selectTool = async (name: string) => {
    fireEvent.keyDown(screen.getByRole('button', { name: 'Tools' }), { key: 'Enter' })
    fireEvent.click(await screen.findByRole('menuitem', { name }))
}

const getStatusText = () => document.querySelector('[data-slot=status-bar]')?.textContent

describe('LayoutPanel', () => {
    test('locks the tools that need a selection and shows the whole layout', () => {
        const { onDeleteSelection } = setup([])

        expect(screen.getByRole('button', { name: 'Duplicate' }).hasAttribute('disabled')).toBe(true)
        expect(screen.getByRole('button', { name: 'Move' }).hasAttribute('disabled')).toBe(true)
        fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
        expect(onDeleteSelection).not.toHaveBeenCalled()
        expect(screen.getByText('No key selected')).toBeTruthy()
        expect(getStatusText()).toStartWith('3 keys3.00 × 1.00 u')
    })

    test('moves only the selected keys by the typed distance', async () => {
        const { store } = setup([2])
        expect(getStatusText()).toStartWith('1 / 3 keys1.00 × 1.00 u')

        fireEvent.click(screen.getByRole('button', { name: 'Move' }))
        fireEvent.change(screen.getByLabelText('dx'), { target: { value: '0.5' } })
        fireEvent.click(screen.getByRole('button', { name: 'Apply' }))

        await waitFor(() => expect(store.document.keyboard?.keys.map((key) => key.x)).toEqual([0, 1, 2.5]))
        expect(store.document.selectedIndices).toEqual([2])
    })

    test('mirrors the selection and selects the new keys', async () => {
        const { store } = setup([1, 2])
        await selectTool('Mirror horizontal')

        expect(store.document.keyboard?.keys.map((key) => key.labels[0])).toEqual(['A', 'B', 'C', 'C', 'B'])
        expect(store.document.selectedIndices).toEqual([3, 4])
    })

    test('removes the legends of the selection only', async () => {
        const { store } = setup([0])
        await selectTool('Remove all legends (selection)')

        expect(store.document.keyboard?.keys.map((key) => key.labels[0] ?? null)).toEqual([null, 'B', 'C'])
    })

    test('draws a color preview without editing and drops it when the selection changes', () => {
        const { store, canvas } = setup([0])
        const before = store.document
        const plainMarkup = canvas.innerHTML

        fireEvent.input(screen.getByLabelText('Key color picker'), { target: { value: PREVIEW_COLOR } })
        expect(canvas.innerHTML).not.toBe(plainMarkup)
        expect(store.document).toBe(before)

        fireEvent.keyDown(canvas, { key: 'Escape' })
        fireEvent.keyDown(canvas, { key: ']', ctrlKey: true })
        expect(store.document.selectedIndices).toEqual([0])
        expect(canvas.innerHTML).toBe(plainMarkup)
    })

    test.each([
        ['another key', { clientX: 81, clientY: 27 }, [1]],
        ['an empty spot', { clientX: 900, clientY: 900 }, []],
    ])('keeps the picked color on the first key when %s is pressed before the picker reports its change', (_, point, nextSelection) => {
        const { store, canvas } = setup([0])
        const [, plainColor] = store.document.keyboard?.keys.map((key) => key.color) ?? []
        const picker = screen.getByLabelText('Key color picker')

        fireEvent.input(picker, { target: { value: PREVIEW_COLOR } })
        fireEvent.pointerDown(canvas, { button: 0, pointerId: 1, ...point })
        fireEvent.pointerUp(canvas, { button: 0, pointerId: 1, ...point })
        fireEvent(picker, new Event('change', { bubbles: true }))

        expect(store.document.selectedIndices).toEqual(nextSelection)
        expect(store.document.keyboard?.keys.map((key) => key.color)).toEqual([PREVIEW_COLOR, plainColor, plainColor])
        expect(store.document.undoStack).toHaveLength(1)
    })
})
