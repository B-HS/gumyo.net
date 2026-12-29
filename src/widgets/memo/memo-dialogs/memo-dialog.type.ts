import type { MemoPage } from '@entities/memo/page/page.schema'

export type MemoDialog =
    | { type: 'create-folder'; parentId: string | null }
    | { type: 'rename-folder'; folder: MemoPage }
    | { type: 'move'; page: MemoPage }
    | { type: 'rename-tag'; name: string }
    | { type: 'remove-tag'; name: string }
    | { type: 'search' }
