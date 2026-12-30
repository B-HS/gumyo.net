'use client'

import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@sharpening/core/components/dialog'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { MoreRowsButton } from '@widgets/memo/database-pane/more-rows-button'

type ChartRowsDialogProps = {
    name: string
    /** What the rows come to on the chart. */
    text: string
    rows: readonly MemoPage[]
    getRowHref: (rowId: string) => string
    onClose: () => void
}

const ROWS_STEP = 100

/** The rows behind a bar, a point or a slice. */
export const ChartRowsDialog: FC<ChartRowsDialogProps> = ({ name, text, rows, getRowHref, onClose }) => {
    const [limit, setLimit] = useState(ROWS_STEP)
    const t = useTranslations('memo')
    const getName = usePageName()

    return (
        <Dialog open onOpenChange={(isOpen) => !isOpen && onClose()}>
            <DialogContent data-slot='chart-rows-dialog'>
                <DialogHeader>
                    <DialogTitle className='truncate'>{name}</DialogTitle>
                    <DialogDescription className='tabular-nums'>
                        {t('chart.rowsOf', { value: text, rows: t('database.rowCount', { count: rows.length }) })}
                    </DialogDescription>
                </DialogHeader>
                <ScrollFrame className='border-t border-border'>
                    {rows.length === 0 ? <p className='px-4 py-6 text-center text-xs text-muted-foreground'>{t('chart.noRows')}</p> : null}
                    <ul aria-label={name}>
                        {rows.slice(0, limit).map((row) => (
                            <li key={row.id} className='border-b border-border last:border-b-0'>
                                <MemoLink
                                    href={getRowHref(row.id)}
                                    onClick={onClose}
                                    className='flex h-9 items-center px-4 text-xs outline-none hover:bg-muted/60 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset'>
                                    <span className='truncate leading-normal'>{getName(row)}</span>
                                </MemoLink>
                            </li>
                        ))}
                    </ul>
                    <MoreRowsButton count={rows.length - limit} onPress={() => setLimit(limit + ROWS_STEP)} />
                </ScrollFrame>
            </DialogContent>
        </Dialog>
    )
}
