import { beforeEach, mock } from 'bun:test'
import * as sonner from 'sonner'

const [showSuccess, showError] = [mock(), mock()]

mock.module('sonner', () => ({ ...sonner, toast: { success: showSuccess, error: showError } }))

/**
 * Records the toasts of the test file. Import the tested modules dynamically after this file, because it replaces `sonner`.
 */
export const setUpFakeToast = () => {
    beforeEach(() => {
        showSuccess.mockClear()
        showError.mockClear()
    })

    return { showSuccess, showError }
}
