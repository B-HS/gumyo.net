import { z } from 'zod'
import { requireWriter } from '@entities/iidx-rank/auth/require-writer'
import { FilePurposeSchema, MAX_UPLOAD_REQUEST_BYTES } from '@entities/iidx-rank/file/file.dto'
import { saveUploadedImage } from '@entities/iidx-rank/file/file.server'
import type { UploadFailureReason } from '@entities/upload/store-uploaded-image.server'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { failWithLog } from '@shared/iidx-rank/server/route-failure'
import { getIidxStorage } from '@shared/iidx-rank/server/storage'
import { errorResponse, successResponse } from '@shared/server/route-handler'

const MULTIPART_CONTENT_TYPE = 'multipart/form-data'

const UploadFormSchema = z.object({ file: z.instanceof(File), purpose: FilePurposeSchema })

const TOO_LARGE = { code: 'PAYLOAD_TOO_LARGE', message: '파일 크기가 너무 큽니다.', status: HTTP_STATUS.PAYLOAD_TOO_LARGE }
const UNSUPPORTED_TYPE = {
    code: 'UNSUPPORTED_MEDIA_TYPE',
    message: '지원하지 않는 이미지 형식입니다.',
    status: HTTP_STATUS.UNSUPPORTED_MEDIA_TYPE,
}

const UPLOAD_FAILURES: Record<UploadFailureReason, { code: string; message: string; status: number }> = {
    EMPTY: UNSUPPORTED_TYPE,
    UNSUPPORTED_TYPE,
    CONTENT_MISMATCH: UNSUPPORTED_TYPE,
    TOO_LARGE,
    TOO_MANY_PIXELS: TOO_LARGE,
    RATE_LIMITED: {
        code: 'RATE_LIMITED',
        message: '업로드가 너무 잦습니다. 잠시 후 다시 시도해 주세요.',
        status: HTTP_STATUS.TOO_MANY_REQUESTS,
    },
    STORAGE_UNAVAILABLE: {
        code: 'FILE_STORAGE_UNAVAILABLE',
        message: '파일 저장소를 사용할 수 없습니다.',
        status: HTTP_STATUS.SERVICE_UNAVAILABLE,
    },
}

const createUploadFailure = (reason: UploadFailureReason) => {
    const { code, message, status } = UPLOAD_FAILURES[reason]
    return errorResponse(code, message, status)
}

const readFormData = async (request: Request) => {
    try {
        return await request.formData()
    } catch {
        return null
    }
}

export const POST = async (request: Request) => {
    try {
        const { session, response } = await requireWriter(request)
        if (response) return response

        const storage = getIidxStorage()
        if (storage === null) return createUploadFailure('STORAGE_UNAVAILABLE')
        if (Number(request.headers.get('content-length')) > MAX_UPLOAD_REQUEST_BYTES) return createUploadFailure('TOO_LARGE')
        if (!request.headers.get('content-type')?.toLowerCase().startsWith(MULTIPART_CONTENT_TYPE)) {
            return errorResponse('UNSUPPORTED_MEDIA_TYPE', 'multipart/form-data 형식으로 요청해 주세요.', HTTP_STATUS.UNSUPPORTED_MEDIA_TYPE)
        }

        const formData = await readFormData(request)
        const form = UploadFormSchema.safeParse({ file: formData?.get('file'), purpose: formData?.get('purpose') })
        if (!form.success) return errorResponse('VALIDATION_ERROR', '파일과 용도를 올바르게 보내 주세요.')

        const result = await saveUploadedImage({ userId: session.user.id, storage, ...form.data })
        return result.ok ? successResponse(result.row) : createUploadFailure(result.reason)
    } catch (error) {
        return failWithLog(error, {
            code: 'INTERNAL_ERROR',
            message: '파일을 업로드하지 못했습니다.',
            status: HTTP_STATUS.INTERNAL_SERVER_ERROR,
        })
    }
}
