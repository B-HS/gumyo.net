import { VIEWER_CHANGED_ERROR_CODE } from '@shared/iidx-rank/constants/viewer'

type ImportErrorKey =
    | 'settings.eamusementImportCooldown'
    | 'settings.eamusementImportAuthRequired'
    | 'settings.eamusementFileTooLarge'
    | 'settings.eamusementFileInvalid'
    | 'settings.eamusementFileDp'
    | 'settings.eamusementImportError'
    | 'auth.errors.INVALID_ORIGIN'
    | 'auth.errors.SERVICE_UNAVAILABLE'
    | 'auth.viewerChanged'

type HandoffErrorKey = 'import.errorInvalidPayload' | 'import.errorDp' | 'import.errorTooLarge'

const IMPORT_FILE_ERROR_KEYS = {
    EMPTY: 'common.emptyFile',
    TOO_LARGE: 'settings.eamusementFileTooLarge',
    MALFORMED: 'settings.eamusementFileMalformed',
    INVALID: 'settings.eamusementFileInvalid',
    VERSION_MISMATCH: 'settings.eamusementFileVersionMismatch',
    UNSUPPORTED_STYLE: 'settings.eamusementFileDp',
} as const

const IMPORT_ERROR_KEYS = new Map<string, ImportErrorKey>([
    ['IMPORT_COOLDOWN', 'settings.eamusementImportCooldown'],
    ['AUTH_REQUIRED', 'settings.eamusementImportAuthRequired'],
    ['PAYLOAD_TOO_LARGE', 'settings.eamusementFileTooLarge'],
    ['INVALID_INPUT', 'settings.eamusementFileInvalid'],
    ['MALFORMED_JSON', 'settings.eamusementFileInvalid'],
    ['UNSUPPORTED_MEDIA_TYPE', 'settings.eamusementFileInvalid'],
    ['UNSUPPORTED_STYLE', 'settings.eamusementFileDp'],
    ['ORIGIN_NOT_ALLOWED', 'auth.errors.INVALID_ORIGIN'],
    ['AUTH_UNAVAILABLE', 'auth.errors.SERVICE_UNAVAILABLE'],
    [VIEWER_CHANGED_ERROR_CODE, 'auth.viewerChanged'],
])

const HANDOFF_ERROR_KEYS = new Map<string, HandoffErrorKey>([
    ['INVALID_PAYLOAD', 'import.errorInvalidPayload'],
    ['INVALID_INPUT', 'import.errorInvalidPayload'],
    ['MALFORMED_JSON', 'import.errorInvalidPayload'],
    ['UNSUPPORTED_MEDIA_TYPE', 'import.errorInvalidPayload'],
    ['UNSUPPORTED_STYLE', 'import.errorDp'],
    ['PAYLOAD_TOO_LARGE', 'import.errorTooLarge'],
])

export const getImportFileErrorKey = (status: keyof typeof IMPORT_FILE_ERROR_KEYS) => IMPORT_FILE_ERROR_KEYS[status]

export const getImportErrorKey = (code: string) => IMPORT_ERROR_KEYS.get(code) ?? 'settings.eamusementImportError'

export const getHandoffErrorKey = (code: string) => HANDOFF_ERROR_KEYS.get(code) ?? getImportErrorKey(code)
