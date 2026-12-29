import { bodyApi } from '@entities/memo/body/body.api'
import { databaseApi } from '@entities/memo/database/database.api'
import { fileApi } from '@entities/memo/file/file.api'
import type { ImportJob, ImportProgress } from '@entities/memo/transfer/import.type'
import { planImport } from '@entities/memo/transfer/plan-import'
import { type ImportNews, runImport } from '@entities/memo/transfer/run-import'
import { transferApi } from '@entities/memo/transfer/transfer.api'

export type ImportResult = ImportProgress & { folderId: string | null }

export type ImportFilesOptions = { signal: AbortSignal; onPlan: (count: number) => void; onNews: (news: ImportNews) => void }

/** Reads the files of a job and sends what is in them. */
export const importFiles = async ({ progress, ...job }: ImportJob, { signal, onPlan, onNews }: ImportFilesOptions): Promise<ImportResult> => {
    const plan = await planImport(job)
    onPlan(plan.count)
    const api = { ...transferApi, read: bodyApi.read, add: bodyApi.add, addCsv: databaseApi.addCsv, sendFile: fileApi.send }
    const result = await runImport({ plan, progress, api, signal, onNews })
    return { ...result, folderId: plan.folderId }
}
