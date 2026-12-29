'use client'

import { Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { BarButton } from '@shared/ui/bar-button'
import { BottomBar, type BottomBarProps } from '@shared/ui/bottom-bar'
import { NewRowButton } from '@widgets/memo/database-pane/new-row-button'
import type { ShownView } from '@widgets/memo/database-pane/use-shown-view'
import { ConnectionStatus } from '@widgets/memo/list-pane/connection-status'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'

type ViewFootProps = Pick<BottomBarProps, 'placement' | 'className'> & { state: ShownView; onDialogOpen: (dialog: MemoDialog) => void }

/** How many rows a view has, and the button for a new one. Chosen rows have their own buttons there. */
export const ViewFoot: FC<ViewFootProps> = ({ state, onDialogOpen, ...bar }) => {
    const t = useTranslations('memo')
    const { connection } = useMemoState()
    const { view, source, rows, shown, chosenRows, templates, isReadOnly, isCopying, addRowOf, removeAll, chooseNone } = state

    const renderStatus = () => {
        if (chosenRows.length > 0)
            return <span className='text-2xs leading-normal tabular-nums'>{t('database.chosenRows', { count: chosenRows.length })}</span>
        if (connection !== 'online') return <ConnectionStatus />
        if (source === undefined) return null
        return (
            <span className='text-2xs leading-normal text-muted-foreground tabular-nums'>
                {shown.rows.length < rows.length
                    ? t('database.rowCountShown', { count: shown.rows.length, total: rows.length })
                    : t('database.rowCount', { count: rows.length })}
            </span>
        )
    }

    const renderActions = () => {
        if (isReadOnly || source === undefined || view === undefined) return null
        if (chosenRows.length > 0)
            return (
                <>
                    <BarButton label={t('database.chooseNone')} onClick={chooseNone} />
                    <BarButton label={t('remove')} icon={<Trash2 />} onClick={() => removeAll(chosenRows)} />
                </>
            )
        return (
            <NewRowButton
                templates={templates}
                defaultTemplate={templates.find(({ id }) => id === source.settings.defaultTemplateId)}
                isBusy={isCopying}
                onCreate={(template) => void addRowOf(template)}
                onManage={() => onDialogOpen({ type: 'templates', source, viewId: view.id })}
            />
        )
    }

    return <BottomBar {...bar} status={renderStatus()} actions={renderActions()} />
}
