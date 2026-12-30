'use client'

import type { Editor } from '@tiptap/core'
import { useTranslations } from 'next-intl'
import { type FC, useEffect, useEffectEvent, useState } from 'react'
import { toast } from 'sonner'
import { getBodyOwner } from '@features/memo/body-editor/body-owner'
import type { OpenedPictures } from '@features/memo/drawing/draw-paper'
import type { Drawing } from '@features/memo/drawing/drawing'
import { DrawingDialog } from '@features/memo/drawing/drawing-dialog'
import { createMarkedPicture, readMarkedPicture } from '@features/memo/drawing/marked-picture'
import { openPictureFile } from '@features/memo/drawing/open-picture'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { createCroppedPicture } from '@features/memo/picture-edit/create-cropped-picture'
import type { Crop } from '@features/memo/picture-edit/crop'
import { CropDialog } from '@features/memo/picture-edit/crop-dialog'

type PictureEditorProps = {
    editor: Editor
    fileId: string
    name: string
    way: 'crop' | 'draw'
    /** Gives the id of the new file. The old one stays for the history of the memo. */
    onChange: (fileId: string) => void
    onOpenChange: (isOpen: boolean) => void
}

type OpenedPicture = { content: Blob; photo: HTMLImageElement; drawing: Drawing | null }

/** Opens the picture of a block to cut, turn or draw on it. */
export const PictureEditor: FC<PictureEditorProps> = ({ editor, fileId, name, way, onChange, onOpenChange }) => {
    const [opened, setOpened] = useState<OpenedPicture | null>(null)

    const t = useTranslations('memo')
    const { files, addFiles } = useMemoStore()

    /** What was drawn earlier lies beside the original in the file, so drawing goes on from there. */
    const open = async (): Promise<OpenedPicture> => {
        const content = await files.readContent(fileId)
        const marked = way === 'draw' ? await readMarkedPicture(content) : null
        const original = marked?.original ?? content
        return { content: original, photo: await openPictureFile(original), drawing: marked?.drawing ?? null }
    }

    const keep = async (picture: Blob) => {
        const [added] = await addFiles(getBodyOwner(editor), [new File([picture], name, { type: picture.type })])
        if (added !== undefined) onChange(added.id)
    }

    const handleFailure = useEffectEvent(() => {
        toast.error(t('pictureOpenFailed'))
        onOpenChange(false)
    })
    const handleOpen = useEffectEvent(open)

    useEffect(() => {
        const work = { isStopped: false }
        handleOpen().then(
            (next) => {
                if (!work.isStopped) setOpened(next)
            },
            () => {
                if (!work.isStopped) handleFailure()
            },
        )
        return () => {
            work.isStopped = true
        }
    }, [])

    if (opened === null) return null
    const { content, photo, drawing } = opened
    if (way === 'crop')
        return (
            <CropDialog
                photo={photo}
                onSave={async (quarters: number, crop: Crop) => keep(await createCroppedPicture(photo, quarters, crop, content.type))}
                onOpenChange={onOpenChange}
            />
        )
    return (
        <DrawingDialog
            drawing={drawing}
            photo={photo}
            onSave={async (next: Drawing, pictures: OpenedPictures) => keep(await createMarkedPicture(content, photo, next, pictures))}
            onOpenChange={onOpenChange}
        />
    )
}
