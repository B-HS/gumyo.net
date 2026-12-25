import 'server-only'
import { ApiError } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'

export const isTrustedOrigin = (origin: string | null, allowedOrigins: readonly string[]) => origin !== null && allowedOrigins.includes(origin)

export const assertTrustedOrigin = (request: Request, allowedOrigins: readonly string[]) => {
    if (isTrustedOrigin(request.headers.get('origin'), allowedOrigins)) return
    throw new ApiError('ORIGIN_NOT_ALLOWED', undefined, { status: HTTP_STATUS.FORBIDDEN })
}
