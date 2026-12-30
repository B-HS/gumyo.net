'use client'

import { ChevronsDownUp, ChevronsUpDown, Download, Ellipsis, Files, Paperclip, PencilLine, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import dynamic from 'next/dynamic'
import { type FC, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import type { AttachmentBlockProps } from '@features/memo/attachment/attachment-block.type'
import { FileNote } from '@features/memo/attachment/file-note'
import { useFileActions } from '@features/memo/attachment/use-file-actions'
import { useMemoFile } from '@features/memo/memo-store/use-memo-file'
import { NameDialog } from '@features/name-dialog/name-dialog'
import { useHasBeenSeen } from '@shared/hooks/use-has-been-seen'
import { formatFileSize } from '@shared/lib/format-file-size'
import { FILE_NAME_MAX_LENGTH } from '@shared/memo/constants/site'
import { ActionMenu } from '@shared/ui/action-menu'

const PdfEditor = dynamic(() => import('@features/memo/pdf/pdf-editor').then((module) => module.PdfEditor))

const PdfView = dynamic(() => import('@features/memo/pdf/pdf-view').then((module) => module.PdfView))

const PREVIEW = 'preview'
const PDF_TYPE = 'application/pdf'
const PRESS_CLASS =
    'flex min-w-0 flex-1 items-center gap-2 px-3 py-1.5 text-start hover:bg-muted/60 focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-ring'

/** A file in the text. A PDF opens in a new tab or right here, and any other file is saved. */
export const FileBlock: FC<AttachmentBlockProps> = ({ fileId, attributes, editor, updateAttributes, deleteNode }) => {
    const [isEditing, setIsEditing] = useState(false)
    const [isRenaming, setIsRenaming] = useState(false)

    const t = useTranslations('memo')
    const { ref, hasBeenSeen } = useHasBeenSeen()
    const { download, rename } = useFileActions()
    const file = useMemoFile(fileId, hasBeenSeen)

    const isPdf = file.info?.kind === 'pdf' || file.info?.mimeType === PDF_TYPE
    const name = (typeof attributes.name === 'string' && attributes.name) || file.info?.name || t('blockCard.file')
    const isOpen = isPdf && attributes.view === PREVIEW && file.url !== null
    const size = file.info?.sizeBytes ?? null

    const items = [
        ...(isPdf && editor.isEditable
            ? [
                  {
                      key: 'view',
                      label: t(isOpen ? 'fileFold' : 'fileUnfold'),
                      icon: isOpen ? <ChevronsDownUp /> : <ChevronsUpDown />,
                      onSelect: () => updateAttributes({ view: isOpen ? null : PREVIEW }),
                  },
                  ...(file.url === null ? [] : [{ key: 'pages', label: t('pdfEdit'), icon: <Files />, onSelect: () => setIsEditing(true) }]),
              ]
            : []),
        ...(editor.isEditable ? [{ key: 'rename', label: t('rename'), icon: <PencilLine />, onSelect: () => setIsRenaming(true) }] : []),
        ...(file.url === null
            ? []
            : [{ key: 'download', label: t('fileDownload'), icon: <Download />, onSelect: () => void download(fileId, name) }]),
        ...(editor.isEditable ? [{ key: 'remove', label: t('remove'), icon: <Trash2 />, isDestructive: true, onSelect: deleteNode }] : []),
    ]

    const content = (
        <>
            <Paperclip aria-hidden='true' className='size-3.5 shrink-0 text-muted-foreground' />
            <span className='min-w-0 text-xs leading-5 wrap-anywhere'>{name}</span>
            {size === null ? null : (
                <span className='shrink-0 font-mono text-2xs leading-5 text-muted-foreground tabular-nums'>{formatFileSize(size)}</span>
            )}
        </>
    )

    return (
        <div ref={ref} data-slot='file-block' className='flex w-full flex-col items-start gap-1'>
            <div className='flex max-w-full items-stretch border border-border bg-card'>
                {isPdf && file.url !== null ? (
                    <a href={file.url} target='_blank' rel='noopener noreferrer' className={PRESS_CLASS}>
                        {content}
                    </a>
                ) : (
                    <button type='button' disabled={file.url === null} onClick={() => void download(fileId, name)} className={PRESS_CLASS}>
                        {content}
                    </button>
                )}
                <ActionMenu
                    trigger={
                        <Button type='button' size='icon-sm' variant='ghost' aria-label={t('fileMenu', { name })} className='h-auto print:hidden'>
                            <Ellipsis aria-hidden='true' />
                        </Button>
                    }
                    items={items}
                />
            </div>
            {isOpen && file.url !== null ? <PdfView key={fileId} fileId={fileId} name={name} /> : null}
            <FileNote fileId={fileId} file={file} />
            {isEditing ? (
                <PdfEditor
                    editor={editor}
                    fileId={fileId}
                    name={file.info?.name ?? name}
                    kind={file.info?.kind}
                    onChange={(next) => updateAttributes({ fileId: next })}
                    onOpenChange={setIsEditing}
                />
            ) : null}
            {isRenaming ? (
                <NameDialog
                    open
                    title={t('rename')}
                    label={t('fileName')}
                    initialName={name}
                    maxLength={FILE_NAME_MAX_LENGTH}
                    submitLabel={t('renameSubmit')}
                    cancelLabel={t('cancel')}
                    onSubmit={async (next) => {
                        updateAttributes({ name: next })
                        if (file.status === 'ready') void rename(fileId, next)
                        return true
                    }}
                    onOpenChange={setIsRenaming}
                />
            ) : null}
        </div>
    )
}
