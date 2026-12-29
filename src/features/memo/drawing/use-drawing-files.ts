'use client'

import { useMemoStore } from '@features/memo/memo-store/use-memo-store'
import type { DrawingFiles } from '@features/memo/drawing/drawing-dialog'
import { readDrawing } from '@features/memo/drawing/drawing'

/** Keeps drawings as files. Drawing on makes new ones, so that an earlier text still shows the earlier picture. */
export const useDrawingFiles = () => {
    const { files } = useMemoStore()

    /** Returns the attributes of the block. */
    const save = async ({ picture, source, width, height }: DrawingFiles) => {
        const [added, addedSource] = await files.add([picture, source], 'drawing')
        return { fileId: added?.id ?? null, sourceFileId: addedSource?.id ?? null, width, height }
    }

    const read = async (sourceFileId: string) => readDrawing(await (await files.readContent(sourceFileId)).text())

    return { save, read }
}
