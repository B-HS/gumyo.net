import type { ImportJob } from '@entities/memo/transfer/import.type'
import type { ImportAnswer } from '@entities/memo/transfer/import-message.type'
import { createBesideStarter } from '@shared/lib/start-beside'

export const startImport = createBesideStarter<ImportJob, ImportAnswer>({
    createWorker: () => new Worker(new URL('./import.worker.ts', import.meta.url), { type: 'module' }),
    loadHere: async () => (await import('@entities/memo/transfer/answer-import')).answerImport,
    isLast: ({ type }) => type === 'done' || type === 'stopped',
    broken: { type: 'stopped', failure: 'failed' },
})

export type StartImport = typeof startImport
