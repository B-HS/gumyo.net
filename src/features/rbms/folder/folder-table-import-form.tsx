'use client'

import { useTranslations } from 'next-intl'
import { type FC, type RefObject, useId, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Checkbox } from '@sharpening/core/components/checkbox'
import { Skeleton } from '@sharpening/core/components/skeleton'
import type { TableSnapshot, TableSnapshotEntry } from '@entities/rbms/table-snapshot/table-snapshot.schema'
import { RbmsLoadError } from '@features/rbms/load-error/rbms-load-error'
import { DialogForm } from '@shared/ui/dialog-form'
import { LoadingRegion } from '@shared/ui/loading-region'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

export type FolderTableImportFormProps = {
    /** `undefined` until the table has been read. */
    table?: TableSnapshot
    isFailed: boolean
    existingMd5s: ReadonlySet<string>
    /** How many charts the folder can still take. */
    capacity: number
    /** Set only while there is no table, for a dialog whose first button would otherwise be cancel. */
    loadingFocusRef: RefObject<HTMLDivElement | null>
    onImport: (entries: TableSnapshotEntry[]) => void
    onRetry: () => Promise<unknown>
}

export const FolderTableImportForm: FC<FolderTableImportFormProps> = ({
    table,
    isFailed,
    existingMd5s,
    capacity,
    loadingFocusRef,
    onImport,
    onRetry,
}) => {
    const [selectedLevels, setSelectedLevels] = useState<readonly string[]>([])

    const titleId = useId()
    const t = useTranslations('pages.folder.tableImport')
    const tUi = useTranslations('ui')

    const levels = table?.levels ?? []
    const selectedEntries = levels.filter(({ level }) => selectedLevels.includes(level)).flatMap(({ entries }) => entries)
    const freshEntries = [...new Map(selectedEntries.filter(({ md5 }) => !existingMd5s.has(md5)).map((entry) => [entry.md5, entry])).values()]
    const freshCount = freshEntries.length
    const duplicateCount = selectedEntries.length - freshCount
    const overflow = freshCount - capacity
    const isAllSelected = levels.length > 0 && selectedLevels.length === levels.length
    const summaries = [
        selectedLevels.length === 0 ? t('chooseLevels') : t('summaryAdd', { count: freshCount }),
        duplicateCount > 0 && t('summaryDuplicates', { count: duplicateCount }),
    ].filter((text) => typeof text === 'string')

    const toggleLevel = (level: string, isSelected: boolean) =>
        setSelectedLevels((current) => (isSelected ? [...current, level] : current.filter((value) => value !== level)))

    return (
        <DialogForm
            submitLabel={freshCount > 0 ? t('submitCount', { count: freshCount }) : t('submit')}
            cancelLabel={tUi('cancel')}
            canSubmit={freshCount > 0 && overflow <= 0}
            onSubmit={() => onImport(freshEntries)}>
            <div ref={table === undefined ? loadingFocusRef : undefined} tabIndex={-1} className='flex min-h-0 flex-col outline-none'>
                {table === undefined && isFailed ? <RbmsLoadError title={t('loadError')} onRetry={onRetry} /> : null}
                {table === undefined && !isFailed ? (
                    <LoadingRegion label={t('loading')} className='p-4'>
                        <Skeleton className='h-48 w-full' />
                    </LoadingRegion>
                ) : null}
                {table === undefined ? null : (
                    <ScrollFrame contentClassName='flex flex-col gap-3 p-4'>
                        <div role='group' aria-labelledby={titleId} className='flex flex-col gap-2'>
                            <div className='flex items-center justify-between gap-2'>
                                <span id={titleId} className='min-w-0 text-xs font-medium text-foreground'>
                                    {t('levels', { name: table.table.name })}
                                </span>
                                <Button
                                    type='button'
                                    variant='ghost'
                                    size='sm'
                                    onClick={() => setSelectedLevels(isAllSelected ? [] : levels.map(({ level }) => level))}>
                                    {isAllSelected ? t('clearAll') : t('selectAll')}
                                </Button>
                            </div>
                            <ul className='grid grid-cols-3 gap-1 sm:grid-cols-4'>
                                {levels.map(({ level, entries }) => (
                                    <li key={level}>
                                        <label className='flex h-9 cursor-pointer items-center gap-2 border border-border px-2 text-xs hover:bg-muted/50 has-data-[state=checked]:border-foreground/60 has-data-[state=checked]:bg-muted'>
                                            <Checkbox
                                                checked={selectedLevels.includes(level)}
                                                onCheckedChange={(checked) => toggleLevel(level, checked === true)}
                                            />
                                            <span className='font-mono font-semibold'>
                                                {table.table.symbol}
                                                {level}
                                            </span>
                                            <span className='ms-auto font-mono text-2xs text-muted-foreground tabular-nums'>{entries.length}</span>
                                        </label>
                                    </li>
                                ))}
                            </ul>
                        </div>
                        <div aria-live='polite' className='flex flex-col gap-1 text-xs'>
                            <p className='tabular-nums'>{summaries.join(' ')}</p>
                            {overflow > 0 ? <p className='text-destructive'>{t('overflow', { capacity, overflow })}</p> : null}
                        </div>
                    </ScrollFrame>
                )}
            </div>
        </DialogForm>
    )
}
