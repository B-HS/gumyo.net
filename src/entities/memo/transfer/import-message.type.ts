import type { ImportResult } from '@entities/memo/transfer/import-files'
import type { ImportNews } from '@entities/memo/transfer/run-import'
import type { TransferFailure } from '@entities/memo/transfer/try-patiently'

export type ImportAnswer =
    | { type: 'plan'; count: number }
    | { type: 'news'; news: ImportNews }
    | { type: 'done'; result: ImportResult }
    | { type: 'stopped'; failure: TransferFailure }
