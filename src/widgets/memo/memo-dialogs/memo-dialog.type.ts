import type { MemoFilter } from '@entities/memo/filter/filter.schema'
import type { MemoPage } from '@entities/memo/page/page.schema'

/** What a smart folder has before the user changes it. */
export type SmartFolderDraft = { name: string; filter: MemoFilter }

export type MemoDialog =
    | { type: 'create-folder'; parentId: string | null }
    | { type: 'rename-folder'; folder: MemoPage }
    | { type: 'move'; page: MemoPage }
    | { type: 'rename-tag'; name: string }
    | { type: 'remove-tag'; name: string }
    | { type: 'search' }
    | { type: 'smart-folder'; folder: MemoPage | null; draft: SmartFolderDraft }
    | { type: 'settings' }
