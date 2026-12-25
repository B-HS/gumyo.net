import { act, fireEvent } from '@testing-library/react'

export const focusByKeyboard = (element: HTMLElement) => {
    fireEvent.keyDown(document.body, { key: 'Tab' })
    act(() => element.focus())
}
