'use client'

import { FileUp } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useId, useRef, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@sharpening/core/components/dialog'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { EXPORT_FORMATS, type ExportFormat } from '@entities/memo/transfer/export.type'
import type { ImportLeft } from '@entities/memo/transfer/import.type'
import { openHref } from '@features/memo/memo-link/open-href'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { LeftList } from '@features/memo/transfer/left-list'
import { useExport } from '@features/memo/transfer/use-export'
import { useImports } from '@features/memo/transfer/use-imports'
import { useFileDrop } from '@shared/hooks/use-file-drop'
import { formatFileSize } from '@shared/lib/format-file-size'
import { createListHref } from '@shared/memo/lib/memo-route'
import { BusyButton } from '@shared/ui/busy-button'
import { CheckboxField } from '@shared/ui/checkbox-field'
import { FileDropOverlay } from '@shared/ui/file-drop-overlay'
import { FilePickerInput } from '@shared/ui/file-picker-input'
import { FormField } from '@shared/ui/form-field'
import { LabeledProgress } from '@shared/ui/labeled-progress'
import { ListRow } from '@shared/ui/list-row'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { RowList } from '@shared/ui/row-list'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { SegmentedControl } from '@shared/ui/segmented-control'

type TransferDialogProps = { onOpenChange: (isOpen: boolean) => void }

const ACCEPT = '.zip,.md,.markdown,.txt,.html,.htm,.enex,.csv,.docx,.pdf'
const SOURCES = ['files', 'documents', 'notion', 'evernote'] as const
const NOTE_CLASS = 'text-xs leading-relaxed text-muted-foreground'

/** Brings memos in from other applications. It goes on after the dialog is closed. */
export const ImportDialog: FC<TransferDialogProps> = ({ onOpenChange }) => {
    const inputRef = useRef<HTMLInputElement>(null)
    const [files, setFiles] = useState<readonly File[]>([])

    const t = useTranslations('memo')
    const { state, begin, resume, pause, discard, dismiss } = useImports()
    const { isDragging, dropTargetProps } = useFileDrop({ onDrop: setFiles, isDisabled: state.status !== 'idle' })

    const { status, count, doneCount, importedCount, fileName, left, failure, folderId, isKept } = state

    const handleOpenChange = (isOpen: boolean) => {
        if (!isOpen) dismiss()
        onOpenChange(isOpen)
    }

    const handleFolderOpen = (id: string) => {
        handleOpenChange(false)
        openHref(createListHref({ type: 'folder', folderId: id }))
    }

    const getReason = ({ reason, count: lostCount = 0 }: ImportLeft) => t(`transfer.importReason.${reason}`, { count: lostCount })

    const renderLeft = () =>
        left.length === 0 ? null : (
            <LeftList title={t('transfer.left', { count: left.length })} items={left.map((one) => ({ name: one.name, reason: getReason(one) }))} />
        )

    const renderChoice = () => (
        <>
            <button
                type='button'
                onClick={() => inputRef.current?.click()}
                className='flex min-h-24 flex-col items-center justify-center gap-2 border border-border px-3 text-xs outline-none hover:bg-muted/40 focus-visible:ring-1 focus-visible:ring-ring'>
                <FileUp aria-hidden='true' className='size-5 text-muted-foreground' />
                <span className='leading-normal font-medium'>{t('transfer.choose')}</span>
                <span className='text-2xs leading-4 text-muted-foreground'>{t('transfer.types')}</span>
            </button>
            <FilePickerInput ref={inputRef} accept={ACCEPT} multiple aria-label={t('transfer.choose')} onSelect={setFiles} />
            {files.length === 0 ? (
                <ul className='flex list-disc flex-col gap-1.5 ps-4 text-xs leading-relaxed marker:text-muted-foreground'>
                    {SOURCES.map((source) => (
                        <li key={source}>{t(`transfer.source.${source}`)}</li>
                    ))}
                </ul>
            ) : (
                <ScrollFrame className='max-h-48 border border-border'>
                    <RowList label={t('transfer.chosen')} hasClosingLine={false}>
                        {files.map(({ name, size }, index) => (
                            <ListRow
                                key={index}
                                title={name}
                                trailing={<span className='font-mono text-2xs text-muted-foreground tabular-nums'>{formatFileSize(size)}</span>}
                            />
                        ))}
                    </RowList>
                </ScrollFrame>
            )}
        </>
    )

    const renderProgress = () => (
        <>
            <LabeledProgress
                label={t('transfer.importing')}
                labelText={fileName === null ? undefined : t('transfer.sendingFile', { name: fileName })}
                value={doneCount}
                max={count ?? undefined}
                valueText={t('transfer.progress', { done: doneCount, count: count ?? 0 })}
            />
            <p className={NOTE_CLASS}>{t(isKept ? 'transfer.goesOn' : 'transfer.goesOnHere')}</p>
        </>
    )

    const renderContent = () => {
        if (status === 'idle') return renderChoice()
        if (status === 'reading') return <ListSkeleton label={t('transfer.reading')} count={3} />
        if (status === 'sending') return renderProgress()
        const text = status === 'done' ? t('transfer.imported', { count: importedCount }) : t(`transfer.stopped.${failure ?? 'paused'}`)
        return (
            <>
                <p role='status' className='text-xs leading-relaxed tabular-nums'>
                    {text}
                </p>
                {status === 'waiting' ? <p className={NOTE_CLASS}>{t('transfer.stoppedAt', { count: importedCount })}</p> : null}
                {renderLeft()}
            </>
        )
    }

    const renderActions = () => {
        if (status === 'idle')
            return (
                <Button type='button' size='sm' disabled={files.length === 0} onClick={() => void begin(files)}>
                    {t('transfer.import')}
                </Button>
            )
        if (status === 'reading' || status === 'sending')
            return (
                <Button type='button' variant='outline' size='sm' onClick={pause}>
                    {t('transfer.pause')}
                </Button>
            )
        if (status === 'waiting')
            return (
                <>
                    <Button type='button' variant='outline' size='sm' onClick={() => void discard()}>
                        {t('transfer.discard')}
                    </Button>
                    <Button type='button' size='sm' onClick={() => void resume()}>
                        {t('transfer.resume')}
                    </Button>
                </>
            )
        return folderId === null ? null : (
            <Button type='button' size='sm' onClick={() => handleFolderOpen(folderId)}>
                {t('transfer.openFolder')}
            </Button>
        )
    }

    return (
        <Dialog open onOpenChange={handleOpenChange}>
            <DialogContent data-slot='import-dialog' {...dropTargetProps}>
                <DialogHeader>
                    <DialogTitle>{t('transfer.import')}</DialogTitle>
                    <DialogDescription>{t('transfer.importDescription')}</DialogDescription>
                </DialogHeader>
                <ScrollFrame contentClassName='flex flex-col gap-3 p-4'>
                    {renderContent()}
                    <FileDropOverlay isDragging={isDragging} title={t('transfer.drop')} />
                </ScrollFrame>
                <DialogFooter>
                    <DialogClose asChild>
                        <Button type='button' variant='ghost' size='sm'>
                            {t(status === 'idle' ? 'cancel' : 'close')}
                        </Button>
                    </DialogClose>
                    {renderActions()}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

/** Makes an archive that opens without the app. */
export const ExportDialog: FC<TransferDialogProps & { root: MemoPage | null }> = ({ root, onOpenChange }) => {
    const id = useId()
    const [format, setFormat] = useState<ExportFormat>('markdown')
    const [includesLocked, setIncludesLocked] = useState(false)

    const t = useTranslations('memo')
    const getName = usePageName()
    const { state, count, lockedCount, openableCount, start, stop } = useExport(root)

    const isBusy = state.status === 'preparing' || state.status === 'running'

    const renderLocked = () => {
        if (lockedCount === 0) return null
        if (openableCount === 0) return <p className={NOTE_CLASS}>{t('transfer.lockedLeft', { count: lockedCount })}</p>
        return (
            <CheckboxField
                id={`${id}-locked`}
                label={t('transfer.lockedInclude', { count: openableCount })}
                description={t('transfer.lockedWarning')}
                checked={includesLocked}
                onCheckedChange={setIncludesLocked}
            />
        )
    }

    const renderContent = () => {
        if (state.status === 'preparing') return <ListSkeleton label={t('transfer.preparing')} count={2} />
        if (state.status === 'running')
            return (
                <>
                    <LabeledProgress
                        label={t('transfer.exporting')}
                        value={state.doneCount}
                        max={count}
                        valueText={t('transfer.progress', { done: state.doneCount, count })}
                    />
                    <p className={NOTE_CLASS}>{t('transfer.staysOpen')}</p>
                </>
            )
        if (state.status === 'done')
            return (
                <>
                    <p role='status' className='text-xs leading-relaxed tabular-nums'>
                        {t('transfer.exported', { count: state.count })}
                    </p>
                    {state.left.length === 0 ? null : (
                        <LeftList
                            title={t('transfer.left', { count: state.left.length })}
                            items={state.left.map(({ name, reason }) => ({ name, reason: t(`transfer.exportReason.${reason}`) }))}
                        />
                    )}
                </>
            )
        return (
            <>
                <FormField label={t('transfer.format')} htmlFor={`${id}-format`} hint={t(`transfer.formatHint.${format}`)}>
                    <SegmentedControl
                        aria-label={t('transfer.format')}
                        options={EXPORT_FORMATS.map((value) => ({ value, label: t(`transfer.formatName.${value}`) }))}
                        value={format}
                        onChange={setFormat}
                        isFullWidth
                    />
                </FormField>
                {renderLocked()}
                {state.status === 'failed' ? (
                    <p role='alert' className='text-xs leading-relaxed text-destructive'>
                        {t(`transfer.exportFailed.${state.failure}`)}
                    </p>
                ) : null}
            </>
        )
    }

    return (
        <Dialog open onOpenChange={onOpenChange}>
            <DialogContent data-slot='export-dialog'>
                <DialogHeader>
                    <DialogTitle>{t('transfer.export')}</DialogTitle>
                    <DialogDescription>
                        {root === null ? t('transfer.exportAll', { count }) : t('transfer.exportSome', { name: getName(root), count })}
                    </DialogDescription>
                </DialogHeader>
                <ScrollFrame contentClassName='flex flex-col gap-4 p-4'>{renderContent()}</ScrollFrame>
                <DialogFooter>
                    {state.status === 'running' ? (
                        <Button type='button' variant='ghost' size='sm' onClick={stop}>
                            {t('cancel')}
                        </Button>
                    ) : (
                        <DialogClose asChild>
                            <Button type='button' variant='ghost' size='sm'>
                                {t(state.status === 'done' ? 'close' : 'cancel')}
                            </Button>
                        </DialogClose>
                    )}
                    {state.status === 'done' ? null : (
                        <BusyButton type='button' disabled={count === 0} isBusy={isBusy} onClick={() => void start(format, includesLocked)}>
                            {t('transfer.exportSubmit')}
                        </BusyButton>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
