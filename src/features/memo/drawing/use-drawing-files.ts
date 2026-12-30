'use client'

import type { Editor } from '@tiptap/core'
import { useTranslations } from 'next-intl'
import { getBodyOwner } from '@features/memo/body-editor/body-owner'
import { createDrawingFiles } from '@features/memo/drawing/create-drawing-files'
import type { OpenedPictures } from '@features/memo/drawing/draw-paper'
import { type Drawing, readDrawing } from '@features/memo/drawing/drawing'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'

/** Keeps drawings as files. Drawing on makes new ones, so that an earlier text still shows the earlier picture. */
export const useDrawingFiles = () => {
    const t = useTranslations('memo')
    const { files, addFiles } = useMemoStore()

    /** Returns the attributes of the block. */
    const save = async (editor: Editor, drawing: Drawing, pictures: OpenedPictures) => {
        const { picture, source, width, height } = await createDrawingFiles(drawing, pictures, t('blockCard.drawing'))
        const [added, addedSource] = await addFiles(getBodyOwner(editor), [picture, source], 'drawing')
        return { fileId: added?.id ?? null, sourceFileId: addedSource?.id ?? null, width, height }
    }

    const read = async (sourceFileId: string) => readDrawing(await (await files.readContent(sourceFileId)).text())

    return { save, read }
}
