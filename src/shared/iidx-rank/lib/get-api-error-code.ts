import { isApiError } from '@shared/api/api-error'

export const API_REQUEST_FAILED_CODE = 'REQUEST_FAILED'

const CLIENT_FAILURE_CODES = ['NETWORK', 'INVALID_RESPONSE']

/**
 * Returns the code sent by our own routes. Every other failure becomes `REQUEST_FAILED`, which the browser extension also receives.
 * @param error - the value that the request rejected with
 */
export const getApiErrorCode = (error: unknown) =>
    isApiError(error) && !CLIENT_FAILURE_CODES.includes(error.code) ? error.code : API_REQUEST_FAILED_CODE
