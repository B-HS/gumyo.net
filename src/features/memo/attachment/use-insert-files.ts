'use client'

import type { Editor } from '@tiptap/core'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { createFileBlock } from '@entities/memo/file/create-file-block'
import { insertBlocks } from '@features/memo/attachment/insert-blocks'
import { getBodyOwner } from '@features/memo/body-editor/body-owner'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'

const EMPTY_FILE = 0

/** Puts files into a text at once. They go to the hub in the background. */
export const useInsertFiles = () => {
    const t = useTranslations('memo')
    const { addFiles } = useMemoStore()

    return async (editor: Editor, files: readonly File[], droppedAt: number | null = null) => {
        const filled = files.filter(({ size }) => size > EMPTY_FILE)
        if (filled.length < files.length) toast.error(t('fileEmpty'))
        if (filled.length === 0) return
        try {
            const added = await addFiles(getBodyOwner(editor), filled)
            insertBlocks(
                editor,
                added.map(({ id, info }) => createFileBlock(id, info)),
                droppedAt,
            )
        } catch {
            toast.error(t('fileRefusedLarge'))
        }
    }
}
