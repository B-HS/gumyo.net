import { connection } from 'next/server'
import { getCatalog } from '@entities/iidx-rank/catalog/catalog.server'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { failWithLog } from '@shared/iidx-rank/server/route-failure'
import { successResponse } from '@shared/server/route-handler'

export const GET = async () => {
    await connection()

    try {
        return successResponse(await getCatalog())
    } catch (error) {
        return failWithLog(error, {
            code: 'CATALOG_UNAVAILABLE',
            message: '곡 목록을 불러오지 못했습니다.',
            status: HTTP_STATUS.SERVICE_UNAVAILABLE,
        })
    }
}
