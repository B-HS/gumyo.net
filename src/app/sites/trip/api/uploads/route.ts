import { z } from 'zod'
import { getAuthOrigins } from '@entities/trip/auth/auth-origins.server'
import { withRouteErrorHandling } from '@entities/trip/auth/route-handler.server'
import { withSession } from '@entities/trip/auth/with-session.server'
import { UPLOAD_FAILURE } from '@entities/trip/upload/upload-issue'
import { saveUploadedImage } from '@entities/trip/upload/upload.repository'
import type { UploadFailureReason } from '@entities/upload/store-uploaded-image.server'
import { ApiError } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { successResponse } from '@shared/server/route-handler'
import { assertTrustedOrigin } from '@shared/server/trusted-origin'
import { UPLOAD_KINDS, UPLOAD_RULE } from '@shared/trip/constants/upload'
import { getTripStorage } from '@shared/trip/server/storage'

const MULTIPART_OVERHEAD_BYTES = 64 * 1024
const MAX_REQUEST_BYTES = UPLOAD_RULE.maxBytes + MULTIPART_OVERHEAD_BYTES

const purposeSchema = z.enum(UPLOAD_KINDS)
const fileSchema = z.instanceof(File)

const createUploadError = (reason: UploadFailureReason) => {
    const { code, message, status } = UPLOAD_FAILURE[reason]
    return new ApiError(code, message, { status })
}

const readUploadForm = async (request: Request) => {
    const formData = await request.formData().catch(() => null)
    const purpose = purposeSchema.safeParse(formData?.get('purpose'))
    if (!purpose.success) throw new ApiError('VALIDATION_ERROR')

    const file = fileSchema.safeParse(formData?.get('file'))
    if (!file.success) throw createUploadError('EMPTY')

    return { kind: purpose.data, file: file.data }
}

export const POST = withRouteErrorHandling(
    withSession(async (request, _context, { user }) => {
        assertTrustedOrigin(request, getAuthOrigins())

        const storage = getTripStorage()
        if (storage === null) throw new ApiError('UPLOAD_NOT_CONFIGURED', undefined, { status: HTTP_STATUS.SERVICE_UNAVAILABLE })
        if (Number(request.headers.get('content-length')) > MAX_REQUEST_BYTES) throw createUploadError('TOO_LARGE')

        const result = await saveUploadedImage({ ownerId: user.id, storage, ...(await readUploadForm(request)) })
        if (!result.ok) throw createUploadError(result.reason)

        return successResponse(result.row)
    }),
)
