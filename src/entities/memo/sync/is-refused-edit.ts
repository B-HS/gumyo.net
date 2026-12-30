import { isApiError } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'

const REFUSED_STATUSES: readonly number[] = [
    HTTP_STATUS.BAD_REQUEST,
    HTTP_STATUS.FORBIDDEN,
    HTTP_STATUS.CONFLICT,
    HTTP_STATUS.PAYLOAD_TOO_LARGE,
    HTTP_STATUS.UNPROCESSABLE_ENTITY,
]

/** Whether the hub does not take an edit however often it is sent. A hub that is busy or away is something else. */
export const isRefusedEdit = (error: unknown) => isApiError(error) && REFUSED_STATUSES.includes(error.status)
