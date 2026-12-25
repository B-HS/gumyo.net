export const LEAVE_REQUEST_EVENT = 'leave-request'

declare global {
    interface WindowEventMap {
        [LEAVE_REQUEST_EVENT]: CustomEvent<() => void>
    }
}

/**
 * Runs `action`, which takes the reader off the current input without a link, such as switching the language.
 * While an `UnsavedChangesGuard` on the screen has unsaved input, it asks first and runs `action` only when the reader agrees.
 */
export const requestLeave = (action: () => void) => {
    const isAllowed = window.dispatchEvent(new CustomEvent(LEAVE_REQUEST_EVENT, { cancelable: true, detail: action }))
    if (isAllowed) action()
}
