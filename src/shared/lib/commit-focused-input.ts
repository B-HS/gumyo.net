import { flushSync } from 'react-dom'

/**
 * Leaves the focused field so that a value held until blur, such as a typed date, reaches its form, then gives the focus back.
 * @returns false when a field outside of any form, such as the input of a date popover, refuses its value
 */
export const commitFocusedInput = () => {
    const field = document.activeElement
    if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement)) return true

    flushSync(() => field.blur())
    const isAccepted = field.form !== null || field.getAttribute('aria-invalid') !== 'true'
    if (field.isConnected) field.focus({ preventScroll: true })

    return isAccepted
}
