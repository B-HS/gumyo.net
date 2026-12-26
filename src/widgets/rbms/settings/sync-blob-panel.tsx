'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type FC, useRef, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { settingKeysQueryOptions } from '@entities/rbms/setting/setting.query-options'
import type { SettingKey } from '@entities/rbms/setting/setting.schema'
import { DataTable, type DataTableColumn } from '@features/rbms/data-table/data-table'
import { EpochTime } from '@features/rbms/epoch-time/epoch-time'
import { SectionFootnote } from '@features/rbms/section-footnote/section-footnote'
import { EmptyState } from '@shared/ui/empty-state'
import { formatCount } from '@shared/ui/format-count'
import { Section } from '@shared/ui/section'
import { useFocusHandoff } from '@shared/ui/use-focus-handoff'
import { SettingsLoadError } from '@widgets/rbms/settings/settings-load-error'
import { SyncBlobContent } from '@widgets/rbms/settings/sync-blob-content'

type SyncBlobPanelProps = { playerId: string }

const SKELETON_ROW_COUNT = 3

export const SyncBlobPanel: FC<SyncBlobPanelProps> = ({ playerId }) => {
    const viewButtonRef = useRef<HTMLButtonElement>(null)
    const [selectedKey, setSelectedKey] = useState<string | null>(null)

    const t = useTranslations('settings.syncBlobPanel')
    const tShared = useTranslations('pages.shared')
    const { data: keys, isError, isFetching, refetch } = useQuery(settingKeysQueryOptions())
    const closeButtonRef = useFocusHandoff(() => () => viewButtonRef.current)

    const openContent = (key: string, button: HTMLButtonElement) => {
        viewButtonRef.current = button
        setSelectedKey(key)
    }

    const columns: DataTableColumn<SettingKey>[] = [
        { key: 'key', label: t('columnKey'), isFlexible: true, isMono: true, renderCell: ({ key }) => key },
        { key: 'format', label: t('columnFormat'), width: 80, renderCell: ({ format }) => format },
        { key: 'size', label: t('columnSize'), width: 96, align: 'end', isMono: true, renderCell: ({ size }) => formatCount(size) },
        {
            key: 'updated_at',
            label: t('columnUpdatedAt'),
            width: 144,
            align: 'end',
            renderCell: ({ updated_at: updatedAt }) => <EpochTime value={updatedAt} />,
        },
        {
            key: 'action',
            label: '',
            width: 72,
            align: 'end',
            renderCell: ({ key }) => (
                <Button type='button' variant='ghost' size='sm' onClick={({ currentTarget }) => openContent(key, currentTarget)}>
                    {t('view')}
                </Button>
            ),
        },
    ]

    const renderList = () => {
        if (!keys && isError) return <SettingsLoadError title={t('loadError')} isRetrying={isFetching} onRetry={refetch} />
        if (keys?.length === 0) return <EmptyState size='section' title={t('emptyTitle')} description={t('emptyDescription')} />

        return (
            <DataTable
                label={keys ? t('caption') : tShared('loading')}
                columns={columns}
                rows={keys}
                getRowKey={({ key }) => key}
                skeletonRowCount={SKELETON_ROW_COUNT}
            />
        )
    }

    return (
        <>
            <Section title={t('title')} foot={<SectionFootnote>{t('footnote')}</SectionFootnote>}>
                {renderList()}
            </Section>
            {selectedKey !== null && (
                <SyncBlobContent playerId={playerId} settingKey={selectedKey} closeButtonRef={closeButtonRef} onClose={() => setSelectedKey(null)} />
            )}
        </>
    )
}
