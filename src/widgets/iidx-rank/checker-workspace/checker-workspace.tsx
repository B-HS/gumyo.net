'use client'

import { Inbox, SearchX, TriangleAlert } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { type CSSProperties, type FC, useLayoutEffect, useRef, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { Typography } from '@sharpening/core/components/typography'
import type { Chart } from '@entities/iidx-rank/catalog/catalog.dto'
import { groupChartsByRank } from '@entities/iidx-rank/catalog/catalog-ranks'
import { compareSeriesVersions } from '@entities/iidx-rank/catalog/catalog-series'
import { useCatalog, useSyncCatalog } from '@entities/iidx-rank/catalog/catalog.query'
import { NO_PLAY_LAMP, type RecordInput } from '@entities/iidx-rank/checker/checker.dto'
import { dismissCheckerTouchHint, useIsCheckerTouchHintVisible } from '@entities/iidx-rank/preferences/checker-touch-hint.client'
import type { DisplayPreferencesInput } from '@entities/iidx-rank/preferences/preferences.dto'
import { ChartDetails } from '@features/iidx-rank/chart-details/chart-details'
import { ChartRankSection } from '@features/iidx-rank/chart-rank-section/chart-rank-section'
import { filterCharts } from '@features/iidx-rank/checker-filters/filter-charts'
import { CheckerTouchHint } from '@features/iidx-rank/checker-touch-hint/checker-touch-hint'
import { MAX_LOGO_OPACITY } from '@shared/iidx-rank/constants/display'
import { useCheckerView } from '@shared/iidx-rank/hooks/use-checker-view'
import { ActionAlert } from '@shared/ui/action-alert'
import { BusyButton } from '@shared/ui/busy-button'
import { EmptyState } from '@shared/ui/empty-state'
import { LoadingRegion } from '@shared/ui/loading-region'
import { RetryButton } from '@shared/ui/retry-button'
import { AuthDialog } from '@widgets/iidx-rank/auth/auth-dialog'
import { CheckerFilterDialog } from '@widgets/iidx-rank/checker-dialogs/checker-filter-dialog'
import { CheckerSettingsDialog } from '@widgets/iidx-rank/checker-dialogs/checker-settings-dialog'
import { CheckerSidebar, type CheckerSidebarProps } from '@widgets/iidx-rank/checker-sidebar/checker-sidebar'
import { CheckerListFrame } from '@widgets/iidx-rank/checker-workspace/checker-list-frame'
import { useCheckerPreferences } from '@widgets/iidx-rank/checker-workspace/use-checker-preferences'
import { useCheckerRecords } from '@widgets/iidx-rank/checker-workspace/use-checker-records'
import { CheckerToolbar } from '@widgets/iidx-rank/checker-toolbar/checker-toolbar'

type CheckerWorkspaceProps = {
    initialUserId: string | null
    initialIsAdmin: boolean
    initialPreferences: DisplayPreferencesInput
    initialAnonymousPreferences: DisplayPreferencesInput | null
}

const SCROLL_VIEWPORT_SELECTOR = '[data-slot="virtual-scroll-viewport"]'

export const CheckerWorkspace: FC<CheckerWorkspaceProps> = ({ initialUserId, initialIsAdmin, initialPreferences, initialAnonymousPreferences }) => {
    const contentRef = useRef<HTMLDivElement>(null)

    const [selectedChart, setSelectedChart] = useState<Chart | null>(null)
    const [isAuthDialogOpen, setIsAuthDialogOpen] = useState(false)
    const [isFiltersOpen, setIsFiltersOpen] = useState(false)
    const [isSettingsOpen, setIsSettingsOpen] = useState(false)

    const t = useTranslations()
    const locale = useLocale()
    const { view, updateView, resetFilters, scrollTopRef } = useCheckerView()
    const isTouchHintVisible = useIsCheckerTouchHintVisible()
    const { data: catalog } = useCatalog()
    const syncCatalog = useSyncCatalog()
    const records = useCheckerRecords({ initialUserId, mode: view.mode, onRequestSignIn: () => setIsAuthDialogOpen(true) })
    const settings = useCheckerPreferences({
        initialUserId,
        initialPreferences,
        initialAnonymousPreferences,
        isAligned: records.isAligned,
    })

    const { charts, source } = catalog
    const { isAuthenticated, isRecordsPending, isLoadFailed, recordsByChartId } = records
    const canSyncCatalog = initialIsAdmin && records.isSessionConfirmed
    const isFilterPending = isRecordsPending && view.isUnplayedOnly
    const visibleCharts = filterCharts({ charts, recordsByChartId, view, locale })
    const versions = [...new Set(charts.map(({ version }) => version))].toSorted((left, right) => compareSeriesVersions(left, right, locale))
    const personalCount = charts.filter((chart) => (view.mode === 'normal' ? chart.normalPersonal : chart.hardPersonal)).length
    const recordedCount = charts.filter(({ id }) => (recordsByChartId.get(id)?.lamp ?? NO_PLAY_LAMP) !== NO_PLAY_LAMP).length
    const opacityStyle: CSSProperties & { '--checker-logo-opacity': number } = {
        '--checker-logo-opacity': settings.preferences.logoOpacity / MAX_LOGO_OPACITY,
    }

    const getRecordsStatus = (): CheckerSidebarProps['recordsStatus'] => {
        if (isRecordsPending) return 'pending'
        if (isLoadFailed) return 'error'
        return isAuthenticated ? 'ready' : 'anonymous'
    }

    const handleSave = (input: RecordInput) =>
        records.save(input, () => setSelectedChart((current) => (current?.id === input.chartId ? null : current)))

    const handleResetFromList = () => {
        resetFilters()
        contentRef.current?.focus({ preventScroll: true })
    }

    const renderList = () => {
        if (settings.isLoading || isFilterPending)
            return (
                <LoadingRegion label={t('checker.loadingRecords')}>
                    <Skeleton className='min-h-[calc(100dvh-var(--sp-dim-sub-bar-height))] w-full' />
                </LoadingRegion>
            )

        if (charts.length === 0)
            return (
                <EmptyState
                    icon={<Inbox />}
                    title={t('checker.emptyCatalogTitle')}
                    description={t('checker.emptyCatalogDescription')}
                    action={
                        canSyncCatalog ? (
                            <BusyButton
                                variant='outline'
                                size='sm'
                                isBusy={syncCatalog.isPending}
                                busyLabel={t('checker.sourceSyncing')}
                                onClick={() => syncCatalog.mutate()}>
                                {t('checker.sourceSync')}
                            </BusyButton>
                        ) : undefined
                    }
                />
            )

        if (visibleCharts.length === 0)
            return (
                <EmptyState
                    icon={<SearchX />}
                    title={t('checker.emptyFilterTitle')}
                    description={t('checker.emptyFilterDescription')}
                    action={
                        <Button variant='outline' size='sm' onClick={handleResetFromList}>
                            {t('checker.resetFilters')}
                        </Button>
                    }
                />
            )

        return groupChartsByRank(visibleCharts, view.mode).map(({ rank, standardCharts, personalCharts }) => (
            <ChartRankSection
                key={rank ?? 'none'}
                rank={rank ?? t('checker.noRank')}
                label={rank ? t('checker.rankSectionLabel', { rank }) : t('checker.noRank')}
                standardCharts={standardCharts}
                personalCharts={personalCharts}
                records={recordsByChartId}
                mode={view.mode}
                versionDisplay={settings.preferences.versionDisplay}
                isRecordsPending={isRecordsPending}
                isDisabled={records.isLocked}
                pendingChartId={records.pendingInput?.chartId ?? null}
                pendingLamp={records.pendingInput?.lamp ?? null}
                onAdvanceLamp={records.advanceLamp}
                onOpenDetails={setSelectedChart}
            />
        ))
    }

    useLayoutEffect(() => {
        const viewport = contentRef.current?.closest(SCROLL_VIEWPORT_SELECTOR)
        if (!viewport) return

        viewport.scrollTop = scrollTopRef.current
        return () => {
            scrollTopRef.current = viewport.scrollTop
        }
    }, [scrollTopRef])

    return (
        <>
            <CheckerSidebar
                source={source}
                chartCount={charts.length}
                personalCount={personalCount}
                recordedCount={recordedCount}
                recordsStatus={getRecordsStatus()}
                sync={canSyncCatalog ? { isPending: syncCatalog.isPending, onSync: () => syncCatalog.mutate() } : undefined}
            />
            <div data-slot='checker-workspace' style={opacityStyle} className='flex min-w-0 flex-1 flex-col md:min-h-0'>
                <CheckerToolbar
                    view={view}
                    resultCount={isFilterPending ? undefined : visibleCharts.length}
                    refresh={isAuthenticated ? records.refresh : undefined}
                    onViewChange={updateView}
                    onResetFilters={resetFilters}
                    onOpenFilters={() => setIsFiltersOpen(true)}
                    onOpenSettings={() => setIsSettingsOpen(true)}
                />
                <CheckerListFrame contentRef={contentRef}>
                    {isTouchHintVisible && charts.length > 0 ? <CheckerTouchHint onDismiss={dismissCheckerTouchHint} /> : null}
                    <Typography
                        asChild
                        variant='muted'
                        className='flex h-8 shrink-0 items-center border-b border-border px-3.5 tabular-nums sm:hidden'>
                        <div>
                            {isFilterPending ? (
                                <Skeleton className='h-4 w-36' />
                            ) : (
                                t('checker.resultSummary', { visible: visibleCharts.length, total: charts.length })
                            )}
                        </div>
                    </Typography>
                    {records.hasLoadError ? (
                        <div className='border-b border-border p-3.5'>
                            <ActionAlert
                                variant='destructive'
                                icon={<TriangleAlert />}
                                title={t('checker.recordLoadErrorTitle')}
                                description={t('checker.recordLoadErrorDescription')}
                                actions={
                                    <RetryButton
                                        label={t('common.retry')}
                                        busyLabel={t('ui.loading')}
                                        nextFocusRef={contentRef}
                                        onRetry={records.retry}
                                    />
                                }
                            />
                        </div>
                    ) : null}
                    {renderList()}
                </CheckerListFrame>
            </div>
            {selectedChart && !isRecordsPending ? (
                <ChartDetails
                    key={`${initialUserId ?? 'anonymous'}:${selectedChart.id}`}
                    chart={selectedChart}
                    record={recordsByChartId.get(selectedChart.id)}
                    mode={view.mode}
                    isAuthenticated={isAuthenticated}
                    isSaving={records.isDetailSaving}
                    isSaveDisabled={isLoadFailed}
                    onOpenChange={(isOpen) => {
                        if (!isOpen) setSelectedChart(null)
                    }}
                    onSave={handleSave}
                    onRequestSignIn={() => setIsAuthDialogOpen(true)}
                />
            ) : null}
            <CheckerFilterDialog
                isOpen={isFiltersOpen}
                onOpenChange={setIsFiltersOpen}
                view={view}
                versions={versions}
                catalogCount={charts.length}
                resultCount={visibleCharts.length}
                isRecordsPending={isRecordsPending}
                onViewChange={updateView}
                onReset={resetFilters}
            />
            <CheckerSettingsDialog
                isOpen={isSettingsOpen}
                isLoadFailed={settings.isLoadFailed}
                onOpenChange={setIsSettingsOpen}
                onRetry={settings.retry}
                value={settings.preferences}
                isLoading={settings.isLoading}
                isSaving={settings.isSaving}
                isAuthenticated={isAuthenticated}
                onPreview={settings.preview}
                onSave={settings.save}
            />
            <AuthDialog open={isAuthDialogOpen} onOpenChange={setIsAuthDialogOpen} />
        </>
    )
}
