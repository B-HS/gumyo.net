import { describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { KEY_UNIT_MM } from '@entities/keyboard-studio/kle/geometry'
import { MovePopover } from '@features/keyboard-studio/move-popover/move-popover'

const setup = () => {
    const onMove = mock()
    render(<MovePopover isDisabled={false} onMove={onMove} />)
    fireEvent.click(screen.getByRole('button', { name: 'Move' }))
    const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
    const apply = () => fireEvent.click(screen.getByRole('button', { name: 'Apply' }))
    return { onMove, type, apply }
}

describe('MovePopover', () => {
    test('moves by key units and closes', async () => {
        const { onMove, type, apply } = setup()
        type('dx', '-1.5')
        type('dy', '2')
        apply()

        await waitFor(() => expect(onMove).toHaveBeenCalledWith(-1.5, 2))
        expect(screen.queryByRole('dialog')).toBeNull()
    })

    test('converts millimeters to key units', async () => {
        const { onMove, type, apply } = setup()
        fireEvent.click(screen.getByRole('switch', { name: 'Values in millimeters' }))
        type('dx', String(KEY_UNIT_MM))
        apply()

        await waitFor(() => expect(onMove).toHaveBeenCalledTimes(1))
        expect(onMove.mock.calls[0]?.[0]).toBeCloseTo(1)
    })

    test('stays open with an error when a value is not a number', async () => {
        const { onMove, type, apply } = setup()
        type('dx', 'abc')
        apply()

        expect(await screen.findByText('Enter a number')).toBeTruthy()
        expect(screen.getByLabelText('dx').getAttribute('aria-invalid')).toBe('true')
        expect(screen.getByLabelText('dy').getAttribute('aria-invalid')).toBe('false')
        expect(screen.getByRole('dialog', { name: 'Move selection' })).toBeTruthy()
        expect(onMove).not.toHaveBeenCalled()
    })
})
