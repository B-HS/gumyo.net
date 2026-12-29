import type { ImportJob } from '@entities/memo/transfer/import.type'
import { importFiles } from '@entities/memo/transfer/import-files'
import type { ImportAnswer } from '@entities/memo/transfer/import-message.type'
import { findTransferFailure } from '@entities/memo/transfer/try-patiently'
import { isApiError } from '@shared/api/api-error'

/** Runs a job and tells of it in messages, which can come from a worker as well. */
export const answerImport = async (job: ImportJob, signal: AbortSignal, answer: (message: ImportAnswer) => void) => {
    try {
        const result = await importFiles(job, {
            signal,
            onPlan: (count) => answer({ type: 'plan', count }),
            onNews: (news) => answer({ type: 'news', news }),
        })
        answer({ type: 'done', result })
    } catch (error) {
        if (signal.aborted) return
        if (!isApiError(error)) console.error('[memo] 가져오기가 멈췄다', error)
        answer({ type: 'stopped', failure: findTransferFailure(error) })
    }
}
