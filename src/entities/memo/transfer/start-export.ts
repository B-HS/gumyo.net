import type { ExportAnswer } from '@entities/memo/transfer/answer-export'
import type { ExportJob } from '@entities/memo/transfer/export.type'
import { createBesideStarter } from '@shared/lib/start-beside'

export const startExport = createBesideStarter<ExportJob, ExportAnswer>({
    createWorker: () => new Worker(new URL('./export.worker.ts', import.meta.url), { type: 'module' }),
    loadHere: async () => (await import('@entities/memo/transfer/answer-export')).answerExport,
    isLast: ({ type }) => type !== 'news',
    broken: { type: 'stopped', failure: 'failed' },
})
