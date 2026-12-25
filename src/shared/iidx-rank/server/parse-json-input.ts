import 'server-only'
import type { z } from 'zod'
import { isApiError } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { readJsonBody } from '@shared/server/read-json-body'
import { errorResponse } from '@shared/server/route-handler'

const DEFAULT_MAX_BYTES = 4096
const JSON_CONTENT_TYPE = 'application/json'

const readContentType = (request: Request) => request.headers.get('content-type')?.split(';', 1)[0]?.trim().toLowerCase()

const createBodyFailure = (error: unknown) =>
    isApiError(error) && error.code === 'PAYLOAD_TOO_LARGE'
        ? errorResponse('PAYLOAD_TOO_LARGE', '요청 본문이 너무 큽니다.', HTTP_STATUS.PAYLOAD_TOO_LARGE)
        : errorResponse('MALFORMED_JSON', '요청 본문을 JSON으로 읽을 수 없습니다.')

export const parseJsonInput = async <Output>(request: Request, schema: z.ZodType<Output>, maxBytes = DEFAULT_MAX_BYTES) => {
    if (readContentType(request) !== JSON_CONTENT_TYPE) {
        return { response: errorResponse('UNSUPPORTED_MEDIA_TYPE', 'JSON 형식으로 요청해 주세요.', HTTP_STATUS.UNSUPPORTED_MEDIA_TYPE) }
    }

    try {
        const parsed = schema.safeParse(await readJsonBody(request, maxBytes))
        return parsed.success ? { input: parsed.data } : { response: errorResponse('INVALID_INPUT', '입력값이 올바르지 않습니다.') }
    } catch (error) {
        return { response: createBodyFailure(error) }
    }
}
