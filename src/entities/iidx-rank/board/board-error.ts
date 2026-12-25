type BoardErrorKey =
    | 'board.errorRateLimited'
    | 'board.errorForbidden'
    | 'board.errorInvalidInput'
    | 'board.errorTooLarge'
    | 'auth.errors.SESSION_EXPIRED'
    | 'auth.errors.INVALID_ORIGIN'

const BOARD_ERROR_KEYS = new Map<string, BoardErrorKey>([
    ['RATE_LIMITED', 'board.errorRateLimited'],
    ['FORBIDDEN', 'board.errorForbidden'],
    ['VALIDATION_ERROR', 'board.errorInvalidInput'],
    ['INVALID_CONTENT', 'board.errorInvalidInput'],
    ['MALFORMED_JSON', 'board.errorInvalidInput'],
    ['PAYLOAD_TOO_LARGE', 'board.errorTooLarge'],
    ['AUTH_REQUIRED', 'auth.errors.SESSION_EXPIRED'],
    ['ORIGIN_NOT_ALLOWED', 'auth.errors.INVALID_ORIGIN'],
])

/**
 * Picks the message key for a refused board write, or null when the caller has to use its own sentence.
 * @param code - code read with `getApiErrorCode`
 */
export const getBoardErrorKey = (code: string) => BOARD_ERROR_KEYS.get(code) ?? null
