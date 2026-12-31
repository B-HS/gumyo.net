'use client'

import type { Editor } from '@tiptap/core'
import { useLocale, useTranslations } from 'next-intl'
import dynamic from 'next/dynamic'
import { type FC, useEffect, useEffectEvent, useRef, useState } from 'react'
import { BookmarkDialog } from '@features/memo/attachment/bookmark-dialog'
import { insertBlocks } from '@features/memo/attachment/insert-blocks'
import type { InsertKind } from '@features/memo/attachment/insert-kind'
import { useInsertFiles } from '@features/memo/attachment/use-insert-files'
import { getBodyOwner } from '@features/memo/body-editor/body-owner'
import { createAiBlock, EMPTY_AI_BLOCK } from '@entities/memo/body/ai-block'
import { useDrawingFiles } from '@features/memo/drawing/use-drawing-files'
import { useInsertRecording } from '@features/memo/audio/use-start-recording'
import { useMemoCommands } from '@features/memo/memo-commands/use-memo-commands'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { openHref } from '@features/memo/memo-link/open-href'
import type { createEventChannel } from '@features/rich-text/create-event-channel'
import type { Locale } from '@shared/i18n/locale'
import { toDateOnly } from '@shared/lib/date-only'
import { createPageHref } from '@shared/memo/lib/memo-route'
import { FilePickerInput } from '@shared/ui/file-picker-input'

type InsertToolsProps = {
    editor: Editor
    /** The memo that the text belongs to. */
    pageId: string
    requests: ReturnType<typeof createEventChannel<InsertKind>>
}

const AiWritingDialog = dynamic(() => import('@features/memo/ai-writing/ai-writing-dialog').then((module) => module.AiWritingDialog))

const DrawingDialog = dynamic(() => import('@features/memo/drawing/drawing-dialog').then((module) => module.DrawingDialog))

const ScanDialog = dynamic(() => import('@features/memo/scan/scan-dialog').then((module) => module.ScanDialog))

const EmbedDialog = dynamic(() => import('@features/memo/embedded-database/embed-dialog').then((module) => module.EmbedDialog))

const InsertButtonDialog = dynamic(() => import('@features/memo/automation/insert-button-dialog').then((module) => module.InsertButtonDialog))

const ArticlePickerDialog = dynamic(() =>
    import('@features/article-picker/article-picker-dialog.client').then((module) => module.ArticlePickerDialog),
)

const PICTURE_TYPES = 'image/*,video/*'
const PDF_TYPE = 'application/pdf'

/** Asks for what goes into the text: files, a drawing, a database, a button or an address. A browser opens its file window only during the press itself, so a request must come straight from one. */
export const InsertTools: FC<InsertToolsProps> = ({ editor, pageId, requests }) => {
    const pictureInputRef = useRef<HTMLInputElement>(null)
    const fileInputRef = useRef<HTMLInputElement>(null)
    const [openKind, setOpenKind] = useState<Exclude<InsertKind, 'image' | 'file' | 'childPage'> | null>(null)

    const insertFiles = useInsertFiles()
    const { save } = useDrawingFiles()
    const t = useTranslations('memo')
    const locale = useLocale() as Locale
    const { addFiles } = useMemoStore()
    const { createMemo } = useMemoCommands()

    /** Opens the new memo, whose name is empty as long as nobody has written one. */
    const insertChild = () => {
        const id = createMemo(pageId)
        if (insertBlocks(editor, [{ type: 'childPage', attrs: { pageId: id } }])) openHref(createPageHref(id, { type: 'all' }))
    }

    const insertScan = async (content: Uint8Array) => {
        const name = `${t('scan')} ${toDateOnly(new Date())}.pdf`
        const [added] = await addFiles(getBodyOwner(editor), [new File([content.slice()], name, { type: PDF_TYPE })], 'scan')
        if (added !== undefined) insertBlocks(editor, [{ type: 'file', attrs: { fileId: added.id, name, view: 'preview' } }])
    }

    const record = useInsertRecording()

    const handleRequest = useEffectEvent((kind: InsertKind) => {
        if (kind === 'image') pictureInputRef.current?.click()
        else if (kind === 'file') fileInputRef.current?.click()
        else if (kind === 'childPage') insertChild()
        else if (kind === 'recording') void record(editor)
        else if (kind === 'meeting') void record(editor, true)
        else if (kind === 'aiBlock') insertBlocks(editor, [createAiBlock(EMPTY_AI_BLOCK)])
        else setOpenKind(kind)
    })

    const handleOpenChange = (isOpen: boolean) => {
        if (!isOpen) setOpenKind(null)
    }

    useEffect(() => requests.subscribe((kind) => handleRequest(kind)), [requests])

    return (
        <>
            <FilePickerInput ref={pictureInputRef} accept={PICTURE_TYPES} multiple onSelect={(files) => void insertFiles(editor, files)} />
            <FilePickerInput ref={fileInputRef} multiple onSelect={(files) => void insertFiles(editor, files)} />
            {openKind === 'drawing' ? (
                <DrawingDialog
                    drawing={null}
                    onSave={async (drawing, pictures) =>
                        void insertBlocks(editor, [{ type: 'drawing', attrs: await save(editor, drawing, pictures) }])
                    }
                    onOpenChange={handleOpenChange}
                />
            ) : null}
            {openKind === 'scan' ? <ScanDialog onSave={insertScan} onOpenChange={handleOpenChange} /> : null}
            {openKind === 'ai' ? <AiWritingDialog editor={editor} pageId={pageId} onOpenChange={handleOpenChange} /> : null}
            {openKind === 'database' ? <EmbedDialog editor={editor} pageId={pageId} onOpenChange={handleOpenChange} /> : null}
            {openKind === 'button' ? <InsertButtonDialog editor={editor} pageId={pageId} onOpenChange={handleOpenChange} /> : null}
            {openKind === 'articleQuote' ? (
                <ArticlePickerDialog
                    locale={locale}
                    onPick={(article) => void insertBlocks(editor, [{ type: 'bookmark', attrs: article }])}
                    onClose={() => setOpenKind(null)}
                    onCloseAutoFocus={(event) => {
                        event.preventDefault()
                        editor.commands.focus()
                    }}
                />
            ) : null}
            {openKind === 'bookmark' ? (
                <BookmarkDialog
                    onInsert={(bookmark) => void insertBlocks(editor, [{ type: 'bookmark', attrs: bookmark }])}
                    onOpenChange={handleOpenChange}
                />
            ) : null}
        </>
    )
}
