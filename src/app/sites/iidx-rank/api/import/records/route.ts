import { revalidateTag } from 'next/cache'
import { getSession } from '@entities/iidx-rank/auth/auth.server'
import { AUTH_UNAVAILABLE_FAILURE } from '@entities/iidx-rank/auth/auth-unavailable.constant'
import { checkRequestViewer } from '@entities/iidx-rank/auth/check-request-viewer.server'
import { createAuthRequiredResponse } from '@entities/iidx-rank/auth/with-session.server'
import { EXTENSION_IMPORT_CHANNEL, type ImportChannel, ImportInputSchema } from '@entities/iidx-rank/eamusement/eamusement.dto'
import { importRecords } from '@entities/iidx-rank/eamusement/eamusement.server'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { IMPORT_CHANNEL_HEADER, IMPORT_MAX_BODY_BYTES, IMPORT_STYLE } from '@shared/iidx-rank/constants/eamusement'
import { RECENT_USERS_TAG, userRecordsTag } from '@shared/iidx-rank/server/cache-tags'
import { parseJsonInput } from '@shared/iidx-rank/server/parse-json-input'
import { isExtensionOrigin, isSiteRequestOrigin } from '@shared/iidx-rank/server/request-origin'
import { failWithLog } from '@shared/iidx-rank/server/route-failure'
import { errorResponse, successResponse } from '@shared/server/route-handler'

const FILE_IMPORT_CHANNEL = 'file' satisfies ImportChannel
const IMPORT_FAILURE = { code: 'INTERNAL_ERROR', message: '기록을 가져오지 못했습니다.', status: HTTP_STATUS.INTERNAL_SERVER_ERROR }

const resolveImportChannel = (request: Request) => {
    const origin = request.headers.get('origin')

    if (isSiteRequestOrigin(origin)) {
        return request.headers.get(IMPORT_CHANNEL_HEADER) === EXTENSION_IMPORT_CHANNEL ? EXTENSION_IMPORT_CHANNEL : FILE_IMPORT_CHANNEL
    }

    return isExtensionOrigin(origin) ? EXTENSION_IMPORT_CHANNEL : null
}

const saveImport = async (request: Request, userId: string, channel: ImportChannel) => {
    try {
        const parsed = await parseJsonInput(request, ImportInputSchema, IMPORT_MAX_BODY_BYTES)
        if (parsed.response) return parsed.response
        if (parsed.input.style !== IMPORT_STYLE.SP) return errorResponse('UNSUPPORTED_STYLE', 'SP 기록만 가져올 수 있습니다.')

        const outcome = await importRecords(userId, channel, parsed.input)
        if (outcome.status === 'COOLDOWN') {
            return errorResponse('IMPORT_COOLDOWN', '잠시 후 다시 시도해 주세요.', HTTP_STATUS.TOO_MANY_REQUESTS)
        }

        revalidateTag(userRecordsTag(userId), { expire: 0 })
        revalidateTag(RECENT_USERS_TAG, { expire: 0 })
        return successResponse(outcome.result)
    } catch (error) {
        return failWithLog(error, IMPORT_FAILURE)
    }
}

export const POST = async (request: Request) => {
    try {
        const channel = resolveImportChannel(request)
        if (channel === null) return errorResponse('ORIGIN_NOT_ALLOWED', '허용되지 않은 출처의 요청입니다.', HTTP_STATUS.FORBIDDEN)

        const session = await getSession()
        if (session === null) return createAuthRequiredResponse()

        return checkRequestViewer(request, session.user.id) ?? (await saveImport(request, session.user.id, channel))
    } catch (error) {
        return failWithLog(error, AUTH_UNAVAILABLE_FAILURE)
    }
}
