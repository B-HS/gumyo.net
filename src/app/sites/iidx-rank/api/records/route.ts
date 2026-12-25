import { revalidateTag } from 'next/cache'
import { getSession } from '@entities/iidx-rank/auth/auth.server'
import { AUTH_UNAVAILABLE_FAILURE } from '@entities/iidx-rank/auth/auth-unavailable.constant'
import { requireWriter } from '@entities/iidx-rank/auth/require-writer'
import { createAuthRequiredResponse } from '@entities/iidx-rank/auth/with-session.server'
import { RecordInputSchema } from '@entities/iidx-rank/checker/checker.dto'
import { getChecker, upsertRecord } from '@entities/iidx-rank/checker/checker.server'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { RECENT_USERS_TAG, userRecordsTag } from '@shared/iidx-rank/server/cache-tags'
import { parseJsonInput } from '@shared/iidx-rank/server/parse-json-input'
import { failWithLog } from '@shared/iidx-rank/server/route-failure'
import { errorResponse, successResponse } from '@shared/server/route-handler'

const READ_FAILURE = { code: 'INTERNAL_ERROR', message: '기록을 불러오지 못했습니다.', status: HTTP_STATUS.INTERNAL_SERVER_ERROR }
const SAVE_FAILURE = { code: 'INTERNAL_ERROR', message: '기록을 저장하지 못했습니다.', status: HTTP_STATUS.INTERNAL_SERVER_ERROR }

const readRecords = async (userId: string) => {
    try {
        return successResponse(await getChecker(userId))
    } catch (error) {
        return failWithLog(error, READ_FAILURE)
    }
}

const saveRecord = async (request: Request, userId: string) => {
    try {
        const parsed = await parseJsonInput(request, RecordInputSchema)
        if (parsed.response) return parsed.response

        const record = await upsertRecord(userId, parsed.input)
        if (record === null) return errorResponse('CHART_UNAVAILABLE', '현재 기록할 수 없는 차트입니다.')

        revalidateTag(userRecordsTag(userId), { expire: 0 })
        revalidateTag(RECENT_USERS_TAG, { expire: 0 })
        return successResponse(record)
    } catch (error) {
        return failWithLog(error, SAVE_FAILURE)
    }
}

export const GET = async () => {
    try {
        const session = await getSession()
        return session === null ? createAuthRequiredResponse() : await readRecords(session.user.id)
    } catch (error) {
        return failWithLog(error, AUTH_UNAVAILABLE_FAILURE)
    }
}

export const PATCH = async (request: Request) => {
    try {
        const writer = await requireWriter(request)
        return writer.response ?? (await saveRecord(request, writer.session.user.id))
    } catch (error) {
        return failWithLog(error, AUTH_UNAVAILABLE_FAILURE)
    }
}
