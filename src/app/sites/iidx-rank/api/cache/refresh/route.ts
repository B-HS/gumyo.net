import { revalidateTag } from 'next/cache'
import { AUTH_UNAVAILABLE_FAILURE } from '@entities/iidx-rank/auth/auth-unavailable.constant'
import { requireWriter } from '@entities/iidx-rank/auth/require-writer'
import { getChecker } from '@entities/iidx-rank/checker/checker.server'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { userRecordsTag } from '@shared/iidx-rank/server/cache-tags'
import { failWithLog } from '@shared/iidx-rank/server/route-failure'
import { successResponse } from '@shared/server/route-handler'

const REFRESH_FAILURE = {
    code: 'INTERNAL_ERROR',
    message: '기록 캐시를 새로고침하지 못했습니다.',
    status: HTTP_STATUS.INTERNAL_SERVER_ERROR,
}

const refreshRecords = async (userId: string) => {
    try {
        revalidateTag(userRecordsTag(userId), { expire: 0 })
        return successResponse(await getChecker(userId))
    } catch (error) {
        return failWithLog(error, REFRESH_FAILURE)
    }
}

export const POST = async (request: Request) => {
    try {
        const writer = await requireWriter(request)
        return writer.response ?? (await refreshRecords(writer.session.user.id))
    } catch (error) {
        return failWithLog(error, AUTH_UNAVAILABLE_FAILURE)
    }
}
