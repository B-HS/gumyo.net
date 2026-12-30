'use client'

import { Database } from 'lucide-react'
import dynamic from 'next/dynamic'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { EmptyState } from '@shared/ui/empty-state'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import type { ShownView } from '@widgets/memo/database-pane/use-shown-view'
import { ViewContent } from '@widgets/memo/database-pane/view-content.client'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'

type ViewBodyProps = { state: ShownView; className?: string; onDialogOpen: (dialog: MemoDialog) => void }

/** Few databases have one, so its code only comes when it is wanted. */
const FormPane = dynamic(() => import('@widgets/memo/database-pane/form-pane.client').then((module) => module.FormPane))

/** The rows of a view, or a word on why they are not there. */
export const ViewBody: FC<ViewBodyProps> = ({ state, className, onDialogOpen }) => {
    const t = useTranslations('memo')
    const { connection } = useMemoState()
    const { view, source, rows, shown, chosenRows } = state

    if (view === undefined || source === undefined) {
        if (connection === 'online') return <ListSkeleton label={t('database.table')} />
        return <EmptyState title={t('database.notHereTitle')} description={t('database.notHereDescription')} icon={<Database />} />
    }
    if (view.type === 'form')
        return <FormPane key={view.id} source={source} view={view} isLocked={state.isLocked} className={className} onDialogOpen={onDialogOpen} />
    return (
        <ViewContent
            key={`${view.id} ${view.type}`}
            source={source}
            view={view}
            shown={shown}
            isFiltered={shown.rows.length < rows.length}
            grouping={state.grouping}
            context={state.context}
            isLocked={state.isLocked}
            isReadOnly={state.isReadOnly}
            openedRowId={state.rowId}
            chosenRowIds={new Set(chosenRows.map(({ id }) => id))}
            getRowHref={state.getRowHref}
            listRowActions={state.listRowActions}
            hasDefaultTemplate={state.defaultTemplate !== undefined}
            onRowCreate={state.addRow}
            onRowStart={state.startRow}
            onRowOpen={state.openRow}
            onRowsChoose={state.setChosenIds}
            onFilter={state.setFilterOpened}
            onDialogOpen={onDialogOpen}
            className={className}
        />
    )
}
