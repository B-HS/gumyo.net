import { connection } from 'next/server'
import { getUserList } from '@entities/iidx-rank/profile/profile.server'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { failWithLog } from '@shared/iidx-rank/server/route-failure'
import { parsePageParam } from '@shared/lib/pagination'
import { errorResponse, successResponse } from '@shared/server/route-handler'

export const GET = async (request: Request) => {
    await connection()

    const page = parsePageParam(new URL(request.url).searchParams.get('page'))
    if (page === null) return errorResponse('VALIDATION_ERROR', '페이지 번호를 확인해 주세요.')

    try {
        return successResponse(await getUserList(page))
    } catch (error) {
        return failWithLog(error, {
            code: 'USERS_UNAVAILABLE',
            message: '사용자 목록을 불러오지 못했습니다.',
            status: HTTP_STATUS.SERVICE_UNAVAILABLE,
        })
    }
}
