import { checkServerActionsKey } from '@shared/server/check-server-actions-key'

export { logRequestError as onRequestError } from '@shared/server/log-request-error'

export const register = checkServerActionsKey
