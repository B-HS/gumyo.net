'use client'

import { FileSpreadsheet } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useRef, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@sharpening/core/components/dialog'
import { type CsvTable, decodeCsv, readCsvCells, readCsvTable } from '@entities/memo/database/csv-parts'
import type { MemoSource } from '@entities/memo/database/database.schema'
import { type CsvResult, useCsv } from '@features/memo/database/use-csv'
import { BusyButton } from '@shared/ui/busy-button'
import { FilePickerInput } from '@shared/ui/file-picker-input'
import { LabeledProgress } from '@shared/ui/labeled-progress'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

type CsvDialogProps = { source: MemoSource; onOpenChange: (isOpen: boolean) => void }

const PREVIEW_COUNT = 5
const ACCEPT = '.csv,.tsv,.txt,text/csv,text/tab-separated-values'
const CELL_CLASS = 'max-w-48 truncate border-e border-b border-border px-2.5 py-1.5 text-start last:border-e-0'

/** Adds the lines of a file as rows. The first line has the names of the properties. */
export const CsvDialog: FC<CsvDialogProps> = ({ source, onOpenChange }) => {
    const inputRef = useRef<HTMLInputElement>(null)
    const [chosen, setChosen] = useState<{ name: string; table: CsvTable | null } | null>(null)
    const [doneCount, setDoneCount] = useState<number | null>(null)
    const [result, setResult] = useState<CsvResult | null>(null)

    const t = useTranslations('memo')
    const { importCsv } = useCsv()

    const table = chosen?.table ?? null
    const isPending = doneCount !== null && result === null

    const handleSelect = async ([file]: File[]) => {
        if (file === undefined) return
        const text = decodeCsv(await file.arrayBuffer())
        setChosen({ name: file.name, table: text === null ? null : readCsvTable(text) })
    }

    const handleImport = async () => {
        if (table === null) return
        setDoneCount(0)
        setResult(await importCsv(source.id, table, setDoneCount))
    }

    const renderPreview = ({ head, lines, separator }: CsvTable) => (
        <div className='flex min-h-0 flex-col gap-2'>
            <ScrollFrame orientation='both' className='border border-b-0 border-border'>
                <table className='w-full border-collapse text-2xs leading-4'>
                    <thead>
                        <tr className='bg-muted/40'>
                            {readCsvCells(head, separator).map((cell, index) => (
                                <th key={index} scope='col' className={CELL_CLASS}>
                                    {cell}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {lines.slice(0, PREVIEW_COUNT).map((line, row) => (
                            <tr key={row}>
                                {readCsvCells(line, separator).map((cell, index) => (
                                    <td key={index} className={CELL_CLASS}>
                                        {cell}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </ScrollFrame>
            <p className='text-2xs leading-4 text-muted-foreground tabular-nums'>{t('database.csvCount', { count: lines.length })}</p>
        </div>
    )

    const renderContent = () => {
        if (result !== null)
            return (
                <div role='status' className='flex flex-col gap-1 text-xs leading-5 tabular-nums'>
                    <p>{t('database.csvDone', { count: result.rowCount })}</p>
                    {result.lostCount === 0 ? null : <p className='text-muted-foreground'>{t('database.csvLost', { count: result.lostCount })}</p>}
                    {result.isComplete ? null : <p className='text-destructive'>{t('database.csvStopped')}</p>}
                </div>
            )
        if (doneCount !== null && table !== null)
            return <LabeledProgress label={t('database.csvProgress')} value={doneCount} max={table.lines.length} />
        return (
            <>
                <button
                    type='button'
                    onClick={() => inputRef.current?.click()}
                    className='flex min-h-11 items-center gap-2 border border-border px-3 text-start text-xs outline-none hover:bg-muted/40 focus-visible:ring-1 focus-visible:ring-ring'>
                    <FileSpreadsheet aria-hidden='true' className='size-4 shrink-0 text-muted-foreground' />
                    <span className='min-w-0 truncate leading-normal'>{chosen?.name ?? t('database.csvChoose')}</span>
                </button>
                <FilePickerInput ref={inputRef} accept={ACCEPT} aria-label={t('database.csvChoose')} onSelect={(files) => void handleSelect(files)} />
                {table === null ? null : renderPreview(table)}
                {chosen !== null && table === null ? (
                    <p role='alert' className='text-2xs leading-4 text-destructive'>
                        {t('database.csvUnreadable')}
                    </p>
                ) : null}
            </>
        )
    }

    return (
        <Dialog open onOpenChange={(isOpen) => !isPending && onOpenChange(isOpen)}>
            <DialogContent data-slot='csv-dialog'>
                <DialogHeader>
                    <DialogTitle>{t('database.csvImport')}</DialogTitle>
                    <DialogDescription>{t('database.csvDescription')}</DialogDescription>
                </DialogHeader>
                <ScrollFrame contentClassName='flex flex-col gap-3 p-4'>{renderContent()}</ScrollFrame>
                <DialogFooter>
                    <DialogClose asChild>
                        <Button type='button' variant='ghost' size='sm' disabled={isPending}>
                            {t(result === null ? 'cancel' : 'close')}
                        </Button>
                    </DialogClose>
                    {result === null ? (
                        <BusyButton type='button' disabled={table === null} isBusy={isPending} onClick={() => void handleImport()}>
                            {t('database.csvSubmit')}
                        </BusyButton>
                    ) : null}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
