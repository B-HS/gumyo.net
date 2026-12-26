import { isApiError } from '@shared/api/api-error'

const MISSING_ADDRESS_CODE = 'NOT_FOUND'

/** Whether the server does not have the address yet. A missing item has a code of its own. */
export const isMissingAddressError = (error: unknown) => isApiError(error) && error.code === MISSING_ADDRESS_CODE
