import { after, NextResponse } from 'next/server'
import { runPendingTripAiJobs } from '@entities/trip/ai/ai-job.runner'
import { pruneExpiredIdempotency } from '@entities/trip/developer-api/idempotency'
import { purgeOrphanedUploads } from '@entities/trip/upload/upload-purge.repository'
import { toLoggableError } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { isCronAuthorized } from '@shared/server/cron-auth'
import { getEnv } from '@shared/trip/server/env'

const TASKS = { dispatch: runPendingTripAiJobs, pruned: pruneExpiredIdempotency, uploads: purgeOrphanedUploads }

const runTask = async ([name, task]: [string, () => Promise<unknown>]) => {
    try {
        await task()
    } catch (error) {
        console.error(`[trip-cron] ${name} 실패`, toLoggableError(error))
    }
}

export const GET = (request: Request) => {
    if (!isCronAuthorized(request, getEnv().CRON_SECRET)) return NextResponse.json({ error: 'unauthorized' }, { status: HTTP_STATUS.UNAUTHORIZED })
    after(() => Promise.all(Object.entries(TASKS).map(runTask)))
    return NextResponse.json({ started: Object.keys(TASKS) })
}
