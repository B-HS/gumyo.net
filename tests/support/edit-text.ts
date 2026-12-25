import { act, screen } from '@testing-library/react'

/** Types into an element edited in place and leaves it, which is when it commits. */
export const editText = (name: string, value: string) => {
    const box = screen.getByRole('textbox', { name })

    act(() => {
        box.focus()
        box.textContent = value
        box.blur()
    })
}
