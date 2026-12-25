import { describe, expect, it, mock } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { RecipientInput } from '@features/mail/recipient-input/recipient-input'
import { MailIntlWrapper } from '@tests/support/mail/mail-wrapper'

const renderInput = (props: Partial<ComponentProps<typeof RecipientInput>> = {}) => {
    const onChange = mock()
    const onPendingTextChange = mock()
    const utils = render(
        <RecipientInput id='to' value={[]} suggestions={[]} onChange={onChange} onPendingTextChange={onPendingTextChange} {...props} />,
        { wrapper: MailIntlWrapper },
    )
    return { ...utils, input: screen.getByRole<HTMLInputElement>('combobox'), onChange, onPendingTextChange }
}

const typeInto = (input: HTMLInputElement, value: string) => {
    fireEvent.focusIn(input)
    fireEvent.change(input, { target: { value } })
    fireEvent.keyUp(input)
}

const pasteText = (input: HTMLInputElement, text: string) => {
    const event = new Event('paste', { bubbles: true, cancelable: true })
    Object.assign(event, { clipboardData: { getData: () => text } })
    act(() => {
        input.dispatchEvent(event)
    })
}

describe('RecipientInput', () => {
    it('adds every address from a pasted list, including display-name forms', () => {
        const { input, onChange } = renderInput()

        pasteText(input, 'kim@example.com, 홍길동 <hong@example.net>; "Lee, J" <lee@example.org>')

        expect(onChange).toHaveBeenCalledWith([
            { name: '', address: 'kim@example.com' },
            { name: '홍길동', address: 'hong@example.net' },
            { name: 'Lee, J', address: 'lee@example.org' },
        ])
        expect(input.value).toBe('')
    })

    it('keeps an address the server would reject in the input and marks it invalid', () => {
        const { input, onChange, onPendingTextChange } = renderInput()

        typeInto(input, 'kim@example.com.')
        fireEvent.keyDown(input, { key: 'Enter' })

        expect(onChange).not.toHaveBeenCalled()
        expect(input.value).toBe('kim@example.com.')
        expect(input.getAttribute('aria-invalid')).toBe('true')
        expect(onPendingTextChange).toHaveBeenLastCalledWith(true)
    })

    it('adds the valid part of a typed list and leaves only the invalid part', () => {
        const { input, onChange, onPendingTextChange } = renderInput({ value: [{ name: '', address: 'kim@example.com' }] })

        typeInto(input, 'KIM@example.com, oops, park@example.net')
        fireEvent.keyDown(input, { key: 'Enter' })

        expect(onChange).toHaveBeenCalledWith([
            { name: '', address: 'kim@example.com' },
            { name: '', address: 'park@example.net' },
        ])
        expect(input.value).toBe('oops')
        expect(onPendingTextChange).toHaveBeenLastCalledWith(true)
    })

    it('reports no pending text once the typed address became a chip', () => {
        const { input, onChange, onPendingTextChange } = renderInput()

        typeInto(input, 'kim@example.com')
        fireEvent.keyDown(input, { key: 'Enter' })

        expect(onChange).toHaveBeenCalledWith([{ name: '', address: 'kim@example.com' }])
        expect(onPendingTextChange).toHaveBeenLastCalledWith(false)
    })

    it('neither adds the address nor submits the form with the Enter that ends a composition', () => {
        const { input, onChange } = renderInput()

        typeInto(input, 'kim@example.com')
        const isAllowed = fireEvent.keyDown(input, { key: 'Enter', keyCode: 229 })

        expect(isAllowed).toBe(false)
        expect(onChange).not.toHaveBeenCalled()
        expect(input.value).toBe('kim@example.com')
    })

    it('commits the typed address when a comma is pressed', () => {
        const { input, onChange } = renderInput()

        typeInto(input, 'kim@example.com')
        fireEvent.keyDown(input, { key: ',' })

        expect(onChange).toHaveBeenCalledWith([{ name: '', address: 'kim@example.com' }])
    })
})

describe('RecipientInput chips', () => {
    const CHIPS = [
        { name: 'Kim', address: 'kim@example.com' },
        { name: '', address: 'park@example.net' },
    ]

    it('names each remove button after its recipient and removes only that chip', () => {
        const { getByRole, onChange } = renderInput({ value: CHIPS })

        fireEvent.click(getByRole('button', { name: 'Remove park@example.net' }))

        expect(getByRole('button', { name: 'Remove Kim' })).toBeDefined()
        expect(onChange).toHaveBeenCalledWith([{ name: 'Kim', address: 'kim@example.com' }])
    })

    it('spaces wrapped 24px chip rows 20px apart on a coarse pointer so remove buttons sit 44px apart', () => {
        const { getByRole } = renderInput({ value: CHIPS })
        const chipRowClasses = getByRole('button', { name: 'Remove Kim' }).parentElement?.parentElement?.className.split(' ')

        expect(chipRowClasses).toContain('flex-wrap')
        expect(chipRowClasses).toContain('pointer-coarse:gap-y-5')
    })

    it('removes the last chip with Backspace when the input is empty', () => {
        const { input, onChange } = renderInput({ value: CHIPS })

        fireEvent.keyDown(input, { key: 'Backspace' })

        expect(onChange).toHaveBeenCalledWith([{ name: 'Kim', address: 'kim@example.com' }])
    })
})

describe('RecipientInput suggestions', () => {
    const SUGGESTIONS = [
        { name: 'Alice Kim', address: 'alice@example.com' },
        { name: '', address: 'bob@example.com' },
    ]

    it('exposes suggestions as a listbox controlled by the combobox input', () => {
        const { input, getByRole, getAllByRole } = renderInput({ suggestions: SUGGESTIONS })
        expect(input.getAttribute('role')).toBe('combobox')
        expect(input.getAttribute('aria-expanded')).toBe('false')

        fireEvent.focusIn(input)

        const listbox = getByRole('listbox', { name: 'Contact suggestions' })
        expect(input.getAttribute('aria-expanded')).toBe('true')
        expect(input.getAttribute('aria-controls')).toBe(listbox.id)
        expect(getAllByRole('option').map((option) => option.textContent)).toEqual(['Alice Kimalice@example.com', 'bob@example.com'])
    })

    it('moves the active option with the arrow keys and adds it with Enter', () => {
        const { input, getAllByRole, onChange } = renderInput({ suggestions: SUGGESTIONS })
        fireEvent.focusIn(input)

        fireEvent.keyDown(input, { key: 'ArrowDown' })
        const [firstOption] = getAllByRole('option')
        expect(input.getAttribute('aria-activedescendant')).toBe(firstOption.id)
        expect(firstOption.getAttribute('aria-selected')).toBe('true')

        fireEvent.keyDown(input, { key: 'Enter' })
        expect(onChange).toHaveBeenCalledWith([{ name: 'Alice Kim', address: 'alice@example.com' }])
    })

    it('adds a suggestion picked with the pointer without leaving the input', () => {
        const { input, getAllByRole, onChange } = renderInput({ suggestions: SUGGESTIONS })
        fireEvent.focusIn(input)

        fireEvent.mouseDown(getAllByRole('option')[1])

        expect(onChange).toHaveBeenCalledWith([{ name: '', address: 'bob@example.com' }])
    })

    it('filters suggestions by the typed text and hides recipients already added', () => {
        const { input, getAllByRole } = renderInput({ suggestions: SUGGESTIONS, value: [{ name: '', address: 'bob@example.com' }] })

        typeInto(input, 'ali')

        expect(getAllByRole('option').map((option) => option.textContent)).toEqual(['Alice Kimalice@example.com'])
    })

    it('closes the suggestions with Escape', () => {
        const { input, queryByRole } = renderInput({ suggestions: SUGGESTIONS })
        fireEvent.focusIn(input)
        expect(queryByRole('listbox')).not.toBeNull()

        fireEvent.keyDown(input, { key: 'Escape' })

        expect(input.getAttribute('aria-expanded')).toBe('false')
        expect(queryByRole('listbox')).toBeNull()
    })
})
