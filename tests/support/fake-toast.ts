import { beforeEach, mock } from 'bun:test'
import * as sonner from 'sonner'

const [showSuccess, showError, showWarning] = [mock(), mock(), mock()]

mock.module('sonner', () => ({ ...sonner, toast: { success: showSuccess, error: showError, warning: showWarning } }))

/**
 * Records the toasts of the test file. Import the tested modules dynamically after this file, because it replaces `sonner`.
 */
export const setUpFakeToast = () => {
    beforeEach(() => {
        showSuccess.mockClear()
        showError.mockClear()
        showWarning.mockClear()
    })

    return { showSuccess, showError, showWarning }
}
