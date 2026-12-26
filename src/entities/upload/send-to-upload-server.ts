import { z } from 'zod'
import { ApiError, type CommonErrorCode } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { toPercent } from '@shared/lib/math'

type UploadRequest = {
    uploadUrl: string
    ticket: { assetId: string | number; s3Key: string; uploadToken: string }
    file: File
    onProgress?: (percent: number) => void
}

export type UploadServerResult =
    | { ok: true; url?: string }
    | { ok: false; reason: 'network' | 'invalidResponse' }
    | { ok: false; reason: 'rejected'; status: number; code?: string; message?: string }

const FIRST_REDIRECT_STATUS = 300
const UPLOAD_FAILED_CODE = 'UPLOAD_FAILED'
const UNAUTHORIZED_CODE: CommonErrorCode = 'UNAUTHORIZED'

const successBodySchema = z.object({ success: z.literal(true), url: z.string().optional() })
const failureBodySchema = z.object({ success: z.literal(false) })
const errorBodySchema = z.object({ error: z.string().min(1) })
const errorCodeBodySchema = z.object({ code: z.string().min(1) })

const parseJson = (text: string): unknown => {
    try {
        return JSON.parse(text)
    } catch {
        return undefined
    }
}

const readResult = ({ status, responseText }: XMLHttpRequest): UploadServerResult => {
    if (status === HTTP_STATUS.NETWORK_FAILURE) return { ok: false, reason: 'network' }

    const body = parseJson(responseText)
    const isSuccessStatus = status >= HTTP_STATUS.OK && status < FIRST_REDIRECT_STATUS
    if (!isSuccessStatus || failureBodySchema.safeParse(body).success)
        return {
            ok: false,
            reason: 'rejected',
            status,
            code: errorCodeBodySchema.safeParse(body).data?.code,
            message: errorBodySchema.safeParse(body).data?.error,
        }

    const parsed = successBodySchema.safeParse(body)
    return parsed.success ? { ok: true, url: parsed.data.url } : { ok: false, reason: 'invalidResponse' }
}

const getRejectionCode = ({ status, code = UPLOAD_FAILED_CODE }: { status: number; code?: string }) =>
    status === HTTP_STATUS.UNAUTHORIZED || code === UNAUTHORIZED_CODE ? UPLOAD_FAILED_CODE : code

/**
 * Turns a failed upload into an `ApiError`. A refusal has the code of the upload server, or `UPLOAD_FAILED` when it sent none.
 * It is never `UNAUTHORIZED`, because a 401 of the upload server means a bad ticket and not an ended login.
 */
export const toUploadError = (failure: Exclude<UploadServerResult, { ok: true }>) => {
    if (failure.reason === 'rejected') return new ApiError(getRejectionCode(failure), failure.message, { status: failure.status })
    return new ApiError(failure.reason === 'network' ? 'NETWORK' : 'INVALID_RESPONSE')
}

/**
 * Sends a file and the ticket from the hub to the upload server, without cookies. Failures are returned, not thrown. The ticket goes first, so that the hub can check it before it takes the file.
 * @param request - `onProgress` gets whole percents from 0 to 100. Leave it out when unused, because listening to the progress makes the browser send a CORS preflight.
 */
export const sendToUploadServer = ({ uploadUrl, ticket, file, onProgress }: UploadRequest) =>
    new Promise<UploadServerResult>((resolve) => {
        const body = new FormData()
        body.append('assetId', String(ticket.assetId))
        body.append('s3Key', ticket.s3Key)
        body.append('uploadToken', ticket.uploadToken)
        body.append('file', file)

        const request = new XMLHttpRequest()
        request.onloadend = () => resolve(readResult(request))
        if (onProgress)
            request.upload.onprogress = ({ lengthComputable, loaded, total }) => {
                if (lengthComputable) onProgress(Math.round(toPercent(loaded, total)))
            }

        request.open('POST', uploadUrl)
        request.send(body)
    })
