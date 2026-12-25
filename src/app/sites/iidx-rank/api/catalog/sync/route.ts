import { revalidateTag } from 'next/cache'
import { requireWriter } from '@entities/iidx-rank/auth/require-writer'
import { CatalogSyncResultSchema } from '@entities/iidx-rank/catalog/catalog.dto'
import { CatalogSyncCooldownError, readCatalogState, syncCatalogFromSource } from '@entities/iidx-rank/catalog/catalog.storage'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { CATALOG_CACHE_TAG } from '@shared/iidx-rank/server/cache-tags'
import { getEnv } from '@shared/iidx-rank/server/env'
import { failWithLog } from '@shared/iidx-rank/server/route-failure'
import { isCronAuthorized } from '@shared/server/cron-auth'
import { errorResponse, successResponse } from '@shared/server/route-handler'

const SYNC_FAILURE = {
    code: 'SYNC_FAILED',
    message: '곡 목록 동기화를 완료하지 못했습니다.',
    status: HTTP_STATUS.SERVICE_UNAVAILABLE,
}
const AUTH_FAILURE = {
    code: 'AUTH_UNAVAILABLE',
    message: '인증 서비스를 사용할 수 없습니다.',
    status: HTTP_STATUS.SERVICE_UNAVAILABLE,
}

const toUtcDate = (isoDateTime: string) => isoDateTime.slice(0, 10)

const runCatalogSync = async () => {
    try {
        const source = await syncCatalogFromSource()
        revalidateTag(CATALOG_CACHE_TAG, { expire: 0 })
        return successResponse(CatalogSyncResultSchema.parse({ source }))
    } catch (error) {
        if (error instanceof CatalogSyncCooldownError) {
            return errorResponse('SYNC_COOLDOWN', '원본 동기화는 잠시 후 다시 시도해 주세요.', HTTP_STATUS.TOO_MANY_REQUESTS)
        }
        return failWithLog(error, SYNC_FAILURE)
    }
}

export const POST = async (request: Request) => {
    try {
        const { response } = await requireWriter(request, { shouldBeAdmin: true })
        if (response !== undefined) return response
    } catch (error) {
        return failWithLog(error, AUTH_FAILURE)
    }

    return await runCatalogSync()
}

export const GET = async (request: Request) => {
    try {
        if (!isCronAuthorized(request, getEnv().CRON_SECRET)) {
            return errorResponse('AUTH_REQUIRED', '허용되지 않은 요청입니다.', HTTP_STATUS.UNAUTHORIZED)
        }

        const { source } = await readCatalogState()
        if (source.fetchedAt !== null && toUtcDate(source.fetchedAt) === toUtcDate(new Date().toISOString())) {
            return successResponse(CatalogSyncResultSchema.parse({ source }))
        }
    } catch (error) {
        return failWithLog(error, SYNC_FAILURE)
    }

    return await runCatalogSync()
}
