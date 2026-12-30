'use client'

import type { Editor } from '@tiptap/core'
import { useTranslations } from 'next-intl'
import { type FC, useEffect, useEffectEvent, useState } from 'react'
import { toast } from 'sonner'
import type { MemoFileKind } from '@entities/memo/file/file.schema'
import { getBodyOwner } from '@features/memo/body-editor/body-owner'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { openEditablePdf } from '@features/memo/pdf/edit-pdf'
import { openPdf, type OpenedPdf } from '@entities/memo/file/open-pdf'
import type { PdfPageDraft } from '@features/memo/pdf/pdf-pages'
import { PdfPagesDialog } from '@features/memo/pdf/pdf-pages-dialog'

type PdfEditorProps = {
    editor: Editor
    fileId: string
    name: string
    kind: MemoFileKind | undefined
    /** Gives the id of the new file. The old one stays for the history of the memo. */
    onChange: (fileId: string) => void
    onOpenChange: (isOpen: boolean) => void
}

type Opened = { content: Uint8Array; pdf: OpenedPdf; pages: readonly PdfPageDraft[] }

const PDF_TYPE = 'application/pdf'

/** Opens the PDF of a block to change its pages. */
export const PdfEditor: FC<PdfEditorProps> = ({ editor, fileId, name, kind, onChange, onOpenChange }) => {
    const [opened, setOpened] = useState<Opened | null>(null)

    const t = useTranslations('memo')
    const { files, addFiles } = useMemoStore()

    const keep = async (content: Uint8Array) => {
        const file = new File([content.slice()], name, { type: PDF_TYPE })
        const [added] = await addFiles(getBodyOwner(editor), [file], kind === 'scan' ? kind : undefined)
        if (added !== undefined) onChange(added.id)
    }

    const handleOpen = useEffectEvent(async (): Promise<Opened> => {
        const { content, pages } = await openEditablePdf(new Uint8Array(await (await files.readContent(fileId)).arrayBuffer()))
        return { content, pages, pdf: await openPdf(content) }
    })
    const handleFailure = useEffectEvent(() => {
        toast.error(t('pdfLocked'))
        onOpenChange(false)
    })

    useEffect(() => {
        const work: { isStopped: boolean; pdf: OpenedPdf | null } = { isStopped: false, pdf: null }
        handleOpen().then(
            (next) => {
                if (work.isStopped) return next.pdf.close()
                work.pdf = next.pdf
                setOpened(next)
            },
            () => {
                if (!work.isStopped) handleFailure()
            },
        )
        return () => {
            work.isStopped = true
            work.pdf?.close()
        }
    }, [])

    return opened === null ? null : <PdfPagesDialog {...opened} onSave={keep} onOpenChange={onOpenChange} />
}
