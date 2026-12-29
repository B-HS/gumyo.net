'use client'

import type { Editor } from '@tiptap/core'
import { getBodyOwner } from '@features/memo/body-editor/body-owner'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'
import type { DrawingFiles } from '@features/memo/drawing/drawing-dialog'
import { readDrawing } from '@features/memo/drawing/drawing'

/** Keeps drawings as files. Drawing on makes new ones, so that an earlier text still shows the earlier picture. */
export const useDrawingFiles = () => {
    const { files, addFiles } = useMemoStore()

    /** Returns the attributes of the block. */
    const save = async (editor: Editor, { picture, source, width, height }: DrawingFiles) => {
        const [added, addedSource] = await addFiles(getBodyOwner(editor), [picture, source], 'drawing')
        return { fileId: added?.id ?? null, sourceFileId: addedSource?.id ?? null, width, height }
    }

    const read = async (sourceFileId: string) => readDrawing(await (await files.readContent(sourceFileId)).text())

    return { save, read }
}
