'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { TableSnapshotSummary } from '@entities/rbms/table-snapshot/table-snapshot.schema'
import { ShellSidebarPortal } from '@features/app-shell/shell-sidebar-portal'
import { CopyButton } from '@shared/ui/copy-button'
import { FactList } from '@shared/ui/fact-list'
import { formatCount } from '@shared/ui/format-count'
import { SectionBar } from '@shared/ui/section-bar'

export type TableSnapshotSidebarProps = { table: TableSnapshotSummary; tableUrl: string }

/** Facts of the table and its address for the game, below the menu of the shell. */
export const TableSnapshotSidebar: FC<TableSnapshotSidebarProps> = ({ table, tableUrl }) => {
    const t = useTranslations()

    return (
        <ShellSidebarPortal>
            <div data-slot='table-snapshot-sidebar' className='min-w-0 bg-sidebar'>
                <SectionBar variant='rail' title={t('browse.table.sidebar.heading')} />
                <div className='border-b border-border'>
                    <FactList
                        variant='rail'
                        items={[
                            { id: 'updated', label: t('browse.table.sidebar.updated'), value: table.last_update },
                            {
                                id: 'counts',
                                label: t('browse.table.sidebar.chartsAndLevels'),
                                value: `${formatCount(table.entry_count)} · ${formatCount(table.level_count)}`,
                            },
                        ]}
                    />
                </div>
                <div className='p-3.5'>
                    <CopyButton
                        text={tableUrl}
                        label={t('browse.table.copyTableUrl')}
                        messages={{ success: t('browse.table.copiedTableUrl'), error: t('pages.copyButton.failed') }}
                    />
                </div>
            </div>
        </ShellSidebarPortal>
    )
}
