'use client'

import { useTranslations } from 'next-intl'
import dynamic from 'next/dynamic'
import { type FC, useState } from 'react'
import { toast } from 'sonner'
import type { AttachmentBlockProps } from '@features/memo/attachment/attachment-block.type'
import { PictureBlock } from '@features/memo/attachment/picture-block'
import type { Drawing } from '@features/memo/drawing/drawing'
import { useDrawingFiles } from '@features/memo/drawing/use-drawing-files'

const DrawingDialog = dynamic(() => import('@features/memo/drawing/drawing-dialog').then((module) => module.DrawingDialog))

/** A drawing in the text. Pressing it goes on with it, as long as its strokes are there. */
export const DrawingBlock: FC<AttachmentBlockProps> = (props) => {
    const [drawing, setDrawing] = useState<Drawing | null>(null)

    const t = useTranslations('memo')
    const { save, read } = useDrawingFiles()

    const {
        attributes: { sourceFileId },
        updateAttributes,
        editor,
    } = props

    const open = async (id: string) => {
        try {
            const found = await read(id)
            if (found === null) toast.error(t('drawingUnknown'))
            else setDrawing(found)
        } catch {
            toast.error(t('drawingFailed'))
        }
    }

    return (
        <>
            <PictureBlock {...props} kind='drawing' onDraw={typeof sourceFileId === 'string' ? () => void open(sourceFileId) : undefined} />
            {drawing === null ? null : (
                <DrawingDialog
                    drawing={drawing}
                    onSave={async (changed, pictures) => updateAttributes(await save(editor, changed, pictures))}
                    onOpenChange={(isOpen) => {
                        if (!isOpen) setDrawing(null)
                    }}
                />
            )}
        </>
    )
}
