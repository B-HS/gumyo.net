import { getSession } from '@entities/iidx-rank/auth/auth.server'
import { createAuthRequiredResponse } from '@entities/iidx-rank/auth/with-session.server'
import { getBlockList } from '@entities/iidx-rank/block/block.server'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { failWithLog } from '@shared/iidx-rank/server/route-failure'
import { successResponse } from '@shared/server/route-handler'

export const GET = async () => {
    try {
        const session = await getSession()
        return session === null ? createAuthRequiredResponse() : successResponse(await getBlockList(session.user.id))
    } catch (error) {
        return failWithLog(error, {
            code: 'INTERNAL_ERROR',
            message: '차단 목록을 불러오지 못했습니다.',
            status: HTTP_STATUS.INTERNAL_SERVER_ERROR,
        })
    }
}
