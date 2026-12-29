import { databaseApi } from '@entities/memo/database/database.api'
import { fileApi } from '@entities/memo/file/file.api'
import type { ExportJob, ExportResult } from '@entities/memo/transfer/export.type'
import { runExport } from '@entities/memo/transfer/run-export'
import { transferApi } from '@entities/memo/transfer/transfer.api'
import { findTransferFailure, type TransferFailure } from '@entities/memo/transfer/try-patiently'
import { isApiError } from '@shared/api/api-error'

export type ExportAnswer =
    { type: 'news'; doneCount: number } | { type: 'done'; result: ExportResult } | { type: 'stopped'; failure: TransferFailure }

/** Makes an archive and tells of it in messages, which can come from a worker as well. */
export const answerExport = async (job: ExportJob, signal: AbortSignal, answer: (message: ExportAnswer) => void) => {
    const api = { exportPages: transferApi.exportPages, readCsv: databaseApi.readCsv, readFile: fileApi.read, readContent: fileApi.readContent }
    try {
        answer({ type: 'done', result: await runExport(job, { api, signal, onProgress: (doneCount) => answer({ type: 'news', doneCount }) }) })
    } catch (error) {
        if (signal.aborted) return
        if (!isApiError(error)) console.error('[memo] 내보내기가 멈췄다', error)
        answer({ type: 'stopped', failure: findTransferFailure(error) })
    }
}
