import { getSession } from '@entities/iidx-rank/auth/auth.server'
import { AUTH_UNAVAILABLE_FAILURE } from '@entities/iidx-rank/auth/auth-unavailable.constant'
import { createAuthRequiredResponse } from '@entities/iidx-rank/auth/with-session.server'
import { getImportStatus } from '@entities/iidx-rank/eamusement/eamusement.server'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { failWithLog } from '@shared/iidx-rank/server/route-failure'
import { successResponse } from '@shared/server/route-handler'

const READ_FAILURE = {
    code: 'INTERNAL_ERROR',
    message: '가져오기 상태를 불러오지 못했습니다.',
    status: HTTP_STATUS.INTERNAL_SERVER_ERROR,
}

const readStatus = async (userId: string) => {
    try {
        return successResponse(await getImportStatus(userId))
    } catch (error) {
        return failWithLog(error, READ_FAILURE)
    }
}

export const GET = async () => {
    try {
        const session = await getSession()
        return session === null ? createAuthRequiredResponse() : await readStatus(session.user.id)
    } catch (error) {
        return failWithLog(error, AUTH_UNAVAILABLE_FAILURE)
    }
}
