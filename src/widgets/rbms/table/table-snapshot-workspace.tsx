'use client'

import { SearchX, TriangleAlert } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useDeferredValue, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Button } from '@sharpening/core/components/button'
import type { TableSnapshot, TableSnapshotEntry } from '@entities/rbms/table-snapshot/table-snapshot.schema'
import type { TableFilterFieldsProps } from '@features/rbms/table/table-filter-fields'
import { TableDeferredGrid } from '@features/rbms/table/table-deferred-grid'
import { TableLevelJump } from '@features/rbms/table/table-level-jump'
import { TableLevelSection } from '@features/rbms/table/table-level-section'
import { TableProgressPanel } from '@features/rbms/table/table-progress-panel'
import { useSitePathname } from '@shared/hooks/use-site-pathname'
import { Link } from '@shared/i18n/navigation'
import { createLoginHref } from '@shared/lib/login-path'
import { CONNECT_PATH } from '@shared/rbms/constants/route'
import { getLevelAnchorId } from '@shared/rbms/lib/level-anchor-id'
import { ActionAlert } from '@shared/ui/action-alert'
import { EmptyState } from '@shared/ui/empty-state'
import { RetryButton } from '@shared/ui/retry-button'
import { jumpToLevel } from '@widgets/rbms/table/jump-to-level'
import { TableChartDialog } from '@widgets/rbms/table/table-chart-dialog'
import { TableFilterBar } from '@widgets/rbms/table/table-filter-bar'
import {
    countActiveTableFilters,
    DEFAULT_TABLE_FILTER,
    filterTableLevels,
    getTableProgress,
    parseTableLampFilter,
    parseTableSort,
    TABLE_LAMP_FILTERS,
    TABLE_SORTS,
} from '@widgets/rbms/table/table-snapshot-filter'
import { TableSnapshotSidebar } from '@widgets/rbms/table/table-snapshot-sidebar'
import type { TableViewer } from '@widgets/rbms/table/table-viewer'
import { useTableFilter } from '@widgets/rbms/table/use-table-filter'
import { useTableRecords } from '@widgets/rbms/table/use-table-records'

export type TableSnapshotWorkspaceProps = { detail: TableSnapshot; tableUrl: string; initialViewer: TableViewer }

const ANY_LEVEL = 'any'
const EAGER_LEVEL_COUNT = 2

const toLevel = (value: string) => (value === ANY_LEVEL ? null : value)

/** One of the tables that come with the server: the progress of the player, the filter and the cards of every level. */
export const TableSnapshotWorkspace: FC<TableSnapshotWorkspaceProps> = ({ detail: { table, levels }, tableUrl, initialViewer }) => {
    const openedCardRef = useRef<HTMLButtonElement>(null)

    const [foldedLevels, setFoldedLevels] = useState<readonly string[]>([])
    const [selectedEntry, setSelectedEntry] = useState<TableSnapshotEntry | null>(null)
    const [isDialogOpen, setIsDialogOpen] = useState(false)

    const t = useTranslations()
    const pathname = useSitePathname()
    const levelNames = levels.map(({ level }) => level)
    const { filter, search, searchText, changeFilter, changeLevelRange, changeSearchText, resetFilter } = useTableFilter(levelNames)
    const { viewer, records, isRecordPending, hasError, retry } = useTableRecords(table.id, initialViewer)
    const deferredSearchText = useDeferredValue(searchText)

    const visibleLevels = filterTableLevels(levels, { ...filter, query: deferredSearchText }, records)
    const visibleLevelNames = new Set(visibleLevels.map(({ level }) => level))
    const isEveryLevelFolded = visibleLevels.length > 0 && visibleLevels.every(({ level }) => foldedLevels.includes(level))
    const isGuest = viewer.status === 'guest'
    const signInLink = {
        href: createLoginHref(`${pathname}${search === '' ? '' : `?${search}`}`),
        label: t('browse.table.workspace.signIn'),
    }
    const connectLink = { href: CONNECT_PATH, label: t('common.shell.connectAccount') }

    const getPrompts = () => {
        if (viewer.status === 'guest')
            return {
                table: { ...signInLink, text: t('browse.table.workspace.loginPrompt') },
                chart: { ...signInLink, text: t('pages.table.chartRecord.signInPrompt') },
            }
        if (viewer.status === 'unlinked')
            return {
                table: { ...connectLink, text: t('browse.table.workspace.connectPrompt') },
                chart: { ...connectLink, text: t('pages.table.chartRecord.connectPrompt') },
            }
        return null
    }
    const prompts = getPrompts()

    const getLevelLabel = (level: string) => `${table.symbol}${level}`

    const levelOptions = [
        { value: ANY_LEVEL, label: t('browse.table.workspace.all') },
        ...levelNames.map((level) => ({ value: level, label: getLevelLabel(level) })),
    ]
    const isSortIgnored = records === null && TABLE_SORTS.some(({ value, needsRecords }) => value === filter.sort && needsRecords)
    const fields: Omit<TableFilterFieldsProps, 'layout'> = {
        from: {
            options: levelOptions,
            defaultOption: ANY_LEVEL,
            value: filter.from ?? ANY_LEVEL,
            onValueChange: (value) => changeLevelRange({ from: toLevel(value) }),
        },
        to: {
            options: levelOptions,
            defaultOption: ANY_LEVEL,
            value: filter.to ?? ANY_LEVEL,
            onValueChange: (value) => changeLevelRange({ to: toLevel(value) }),
        },
        lamp: {
            options: TABLE_LAMP_FILTERS.map(({ value }) => ({ value, label: t(`browse.table.workspace.lampFilters.${value}`) })),
            defaultOption: DEFAULT_TABLE_FILTER.lamp,
            value: records === null ? DEFAULT_TABLE_FILTER.lamp : filter.lamp,
            isDisabled: records === null,
            hint: isGuest ? t('browse.table.workspace.signedOutLampHint') : undefined,
            onValueChange: (value) => changeFilter({ lamp: parseTableLampFilter(value) }),
        },
        sort: {
            options: TABLE_SORTS.map(({ value, needsRecords }) => ({
                value,
                label: t(`browse.table.workspace.sorts.${value}`),
                isDisabled: needsRecords && records === null,
            })),
            defaultOption: DEFAULT_TABLE_FILTER.sort,
            value: isSortIgnored ? DEFAULT_TABLE_FILTER.sort : filter.sort,
            onValueChange: (value) => changeFilter({ sort: parseTableSort(value) }),
        },
    }

    const handleJump = (anchorId: string) => {
        flushSync(() => setFoldedLevels((current) => current.filter((level) => getLevelAnchorId(level, levelNames.indexOf(level)) !== anchorId)))
        jumpToLevel(anchorId)
    }

    const handleLevelOpenChange = (level: string, isOpen: boolean) =>
        setFoldedLevels((current) => (isOpen ? current.filter((foldedLevel) => foldedLevel !== level) : [...current, level]))

    const handleOpenEntry = (entry: TableSnapshotEntry, trigger: HTMLButtonElement) => {
        openedCardRef.current = trigger
        setSelectedEntry(entry)
        setIsDialogOpen(true)
    }

    const handleCloseAutoFocus = (event: Event) => {
        if (!openedCardRef.current?.isConnected) return

        event.preventDefault()
        openedCardRef.current.focus({ preventScroll: true })
    }

    useEffect(() => {
        const anchorId = window.location.hash.slice(1)
        if (anchorId !== '') document.getElementById(anchorId)?.scrollIntoView({ block: 'start', behavior: 'instant' })
    }, [])

    return (
        <>
            {records ? (
                <TableProgressPanel
                    {...getTableProgress(
                        levels.flatMap(({ entries }) => entries),
                        records,
                    )}
                    total={table.entry_count}
                    levels={levels.map(({ level, entries }) => ({
                        ...getTableProgress(entries, records),
                        key: level,
                        label: getLevelLabel(level),
                        total: entries.length,
                    }))}
                />
            ) : null}
            {prompts ? (
                <div className='flex flex-wrap items-center justify-between gap-2 border-b border-border bg-card px-3.5 py-2'>
                    <p className='text-xs text-muted-foreground'>{prompts.table.text}</p>
                    <Button asChild variant='outline' size='sm'>
                        <Link href={prompts.table.href}>{prompts.table.label}</Link>
                    </Button>
                </div>
            ) : null}
            {hasError ? (
                <div className='border-b border-border p-3.5'>
                    <ActionAlert
                        variant='destructive'
                        icon={<TriangleAlert />}
                        description={t('browse.table.workspace.recordsError')}
                        actions={<RetryButton label={t('browse.table.workspace.retry')} busyLabel={t('ui.loading')} onRetry={retry} />}
                    />
                </div>
            ) : null}
            <TableFilterBar
                searchText={searchText}
                fields={fields}
                activeFilterCount={countActiveTableFilters(filter)}
                shownCount={visibleLevels.reduce((total, { entries }) => total + entries.length, 0)}
                totalCount={table.entry_count}
                isEveryLevelFolded={isEveryLevelFolded}
                hasLevels={visibleLevels.length > 0}
                onSearchChange={changeSearchText}
                onReset={resetFilter}
                onToggleLevels={() => setFoldedLevels(isEveryLevelFolded ? [] : levelNames)}
            />
            <TableLevelJump
                items={levels.map(({ level }, index) => ({
                    anchorId: getLevelAnchorId(level, index),
                    label: getLevelLabel(level),
                    isAvailable: visibleLevelNames.has(level),
                }))}
                onJump={handleJump}
            />
            {visibleLevels.length === 0 ? (
                <EmptyState
                    icon={<SearchX />}
                    title={t('browse.table.workspace.emptyTitle')}
                    description={t('browse.table.workspace.emptyDescription')}
                    action={
                        <Button type='button' variant='outline' size='sm' onClick={resetFilter}>
                            {t('browse.table.workspace.resetFilters')}
                        </Button>
                    }
                />
            ) : null}
            {visibleLevels.map(({ level, anchorId, levelEntries, entries }, index) => (
                <TableLevelSection
                    key={level}
                    anchorId={anchorId}
                    label={getLevelLabel(level)}
                    total={levelEntries.length}
                    shown={entries.length}
                    progress={records && getTableProgress(levelEntries, records)}
                    isRecordPending={isRecordPending}
                    isOpen={!foldedLevels.includes(level)}
                    onOpenChange={(isOpen) => handleLevelOpenChange(level, isOpen)}>
                    <TableDeferredGrid
                        isInitiallyMounted={index < EAGER_LEVEL_COUNT}
                        label={t('browse.table.workspace.gridLabel', { level: getLevelLabel(level) })}
                        symbol={table.symbol}
                        entries={entries}
                        records={records}
                        isRecordPending={isRecordPending}
                        onOpen={handleOpenEntry}
                    />
                </TableLevelSection>
            ))}
            <TableSnapshotSidebar table={table} tableUrl={tableUrl} />
            <TableChartDialog
                entry={selectedEntry}
                symbol={table.symbol}
                record={selectedEntry && records ? records[selectedEntry.md5] : undefined}
                isPending={isRecordPending}
                hasError={hasError && records === null}
                prompt={prompts?.chart}
                isOpen={isDialogOpen}
                onOpenChange={setIsDialogOpen}
                onCloseAutoFocus={handleCloseAutoFocus}
            />
        </>
    )
}
