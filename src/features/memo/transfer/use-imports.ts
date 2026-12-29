'use client'

import { useTranslations } from 'next-intl'
import { useSyncExternalStore } from 'react'
import { toast } from 'sonner'
import { findNotesFolder } from '@entities/memo/page/page-tree'
import { INITIAL_IMPORT } from '@entities/memo/transfer/create-import-store'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { useSendEverything } from '@features/memo/memo-store/use-send-everything'

/** Brings memos in from files. It goes on in the background, whatever is on the screen. */
export const useImports = () => {
    const t = useTranslations('memo')
    const { imports, getState } = useMemoStore()
    const sendEverything = useSendEverything()
    const state = useSyncExternalStore(imports.subscribe, imports.getState, () => INITIAL_IMPORT)

    /** The hub has to know the folder that the memos go into, so what waits on this device goes first. */
    const begin = async (files: readonly File[]) => {
        try {
            await sendEverything()
        } catch {
            toast.error(t('transfer.needsConnection'))
            return
        }
        await imports.begin({
            files,
            parentId: null,
            memoParentId: findNotesFolder(getState().pages)?.id ?? null,
            name: t('transfer.folderName'),
        })
    }

    const { resume, pause, discard, dismiss } = imports
    return { state, begin, resume, pause, discard, dismiss }
}
