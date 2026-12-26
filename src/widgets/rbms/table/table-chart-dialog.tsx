'use client'

import type { ComponentProps, FC } from 'react'
import { Dialog, DialogContent } from '@sharpening/core/components/dialog'
import type { TableSnapshotEntry } from '@entities/rbms/table-snapshot/table-snapshot.schema'
import { TableChartDetails, type TableChartDetailsProps } from '@widgets/rbms/table/table-chart-details'

export type TableChartDialogProps = Omit<TableChartDetailsProps, 'entry'> &
    Pick<ComponentProps<typeof DialogContent>, 'onCloseAutoFocus'> & {
        /** Keep the last chart while the dialog closes, so that it does not empty before it is gone. */
        entry: TableSnapshotEntry | null
        isOpen: boolean
        onOpenChange: (isOpen: boolean) => void
    }

export const TableChartDialog: FC<TableChartDialogProps> = ({ entry, isOpen, onOpenChange, onCloseAutoFocus, ...detailsProps }) => (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
        <DialogContent data-slot='table-chart-dialog' onCloseAutoFocus={onCloseAutoFocus}>
            {entry ? <TableChartDetails entry={entry} {...detailsProps} /> : null}
        </DialogContent>
    </Dialog>
)
