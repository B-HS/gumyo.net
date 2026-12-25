'use client'

import { type FC, useState } from 'react'
import { RefreshCw, Search, Settings, SlidersHorizontal } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Badge } from '@sharpening/core/components/badge'
import { Input } from '@sharpening/core/components/input'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { DIFFICULTIES, RANKS } from '@entities/iidx-rank/catalog/catalog.dto'
import { AppSidebarTrigger } from '@features/app-shell/app-sidebar-trigger'
import { countActiveFilters } from '@features/iidx-rank/checker-filters/filter-charts'
import { CheckerModeToggle } from '@features/iidx-rank/checker-mode-toggle/checker-mode-toggle'
import { type CheckerView, DEFAULT_CHECKER_FILTERS } from '@shared/iidx-rank/constants/checker'
import { BarButton } from '@shared/ui/bar-button'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { ConditionBar, type ConditionBarItem } from '@shared/ui/condition-bar'

export type CheckerToolbarProps = {
    view: CheckerView
    resultCount?: number
    isLoading?: boolean
    refresh?: { isPending: boolean; isDisabled: boolean; onRefresh: () => void }
    onViewChange: (changes: Partial<CheckerView>) => void
    onResetFilters: () => void
    onOpenFilters: () => void
    onOpenSettings: () => void
}

/**
 * Title bar of the difficulty table and the row of applied filters under it. Without `resultCount` the count is a placeholder.
 * `refresh` is for a signed-in viewer. `isLoading` blocks every control while the table itself is not there yet.
 */
export const CheckerToolbar: FC<CheckerToolbarProps> = ({
    view,
    resultCount,
    isLoading = false,
    refresh,
    onViewChange,
    onResetFilters,
    onOpenFilters,
    onOpenSettings,
}) => {
    const [filterButton, setFilterButton] = useState<HTMLButtonElement | null>(null)
    const t = useTranslations()

    const search = view.search.trim()
    const difficulty = DIFFICULTIES.find((item) => item === view.difficulty)
    const rank = RANKS.find((item) => item === view.rank)
    const activeFilterCount = countActiveFilters(view)

    const handleRemove = (changes: Partial<CheckerView>) => {
        onViewChange(changes)
        if (activeFilterCount === 1) filterButton?.focus()
    }

    const handleReset = () => {
        onResetFilters()
        filterButton?.focus()
    }

    const difficultyLabel = difficulty ? t(`difficulty.${difficulty}`) : view.difficulty
    const rankLabel = rank ? t('checker.rankSectionLabel', { rank: t(`rank.${rank}`) }) : t('checker.noRank')
    const conditions: (Pick<ConditionBarItem, 'id' | 'label' | 'name'> & { isApplied: boolean; reset: Partial<CheckerView> })[] = [
        {
            id: 'search',
            label: search,
            name: `${t('checker.searchLabel')} ${search}`,
            isApplied: search !== '',
            reset: { search: DEFAULT_CHECKER_FILTERS.search },
        },
        {
            id: 'difficulty',
            label: difficultyLabel,
            name: `${t('checker.difficultyLabel')} ${difficultyLabel}`,
            isApplied: view.difficulty !== DEFAULT_CHECKER_FILTERS.difficulty,
            reset: { difficulty: DEFAULT_CHECKER_FILTERS.difficulty },
        },
        {
            id: 'version',
            label: view.version,
            name: `${t('checker.versionLabel')} ${view.version}`,
            isApplied: view.version !== DEFAULT_CHECKER_FILTERS.version,
            reset: { version: DEFAULT_CHECKER_FILTERS.version },
        },
        {
            id: 'rank',
            label: rankLabel,
            name: rankLabel,
            isApplied: view.rank !== DEFAULT_CHECKER_FILTERS.rank,
            reset: { rank: DEFAULT_CHECKER_FILTERS.rank },
        },
        {
            id: 'personal',
            label: t('checker.personalOnly'),
            name: t('checker.personalOnly'),
            isApplied: view.isPersonalOnly,
            reset: { isPersonalOnly: DEFAULT_CHECKER_FILTERS.isPersonalOnly },
        },
        {
            id: 'unplayed',
            label: t('checker.unplayedOnly'),
            name: t('checker.unplayedOnly'),
            isApplied: view.isUnplayedOnly,
            reset: { isUnplayedOnly: DEFAULT_CHECKER_FILTERS.isUnplayedOnly },
        },
    ]

    return (
        <>
            <header
                data-slot='checker-toolbar'
                className='sticky top-0 z-30 flex h-sub-bar shrink-0 items-stretch justify-between border-b border-border bg-card md:static'>
                <div className='flex min-w-0 flex-1 items-stretch'>
                    <AppSidebarTrigger />
                    <div className='relative flex min-w-0 flex-1 items-stretch md:hidden'>
                        <Search
                            aria-hidden='true'
                            className='pointer-events-none absolute inset-s-3 inset-y-0 my-auto size-3.5 text-muted-foreground max-sm:hidden'
                        />
                        <Input
                            type='search'
                            value={view.search}
                            disabled={isLoading}
                            aria-label={t('checker.searchLabel')}
                            placeholder={t('checker.searchPlaceholder')}
                            enterKeyHint='search'
                            autoComplete='off'
                            onChange={(event) => onViewChange({ search: event.target.value })}
                            className='h-full appearance-none rounded-none border-0 px-3 py-0 text-ellipsis focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset sm:ps-9'
                        />
                    </div>
                    <div className='flex min-w-0 items-center gap-3 max-md:sr-only md:px-3.5'>
                        <h1 className='min-w-0 truncate text-xs leading-normal font-semibold text-foreground'>
                            {t('checker.headingWithMode', { mode: t(view.mode === 'normal' ? 'checker.normalMode' : 'checker.hardMode') })}
                        </h1>
                        <p className='min-w-0 shrink-99 truncate text-2xs leading-normal text-muted-foreground max-md:hidden'>
                            {t('checker.description')}
                        </p>
                    </div>
                </div>
                <div className='flex shrink-0 items-stretch'>
                    <div className='flex min-w-24 items-center justify-end px-3 text-2xs text-muted-foreground tabular-nums max-sm:hidden'>
                        {resultCount === undefined ? <Skeleton className='h-3 w-16' /> : t('checker.resultCount', { count: resultCount })}
                    </div>
                    <CheckerModeToggle value={view.mode} isDisabled={isLoading} onValueChange={(mode) => onViewChange({ mode })} />
                    {refresh ? (
                        <BarIconButton
                            label={t('checker.refreshRecords')}
                            isBusy={refresh.isPending}
                            disabled={refresh.isDisabled}
                            onClick={refresh.onRefresh}>
                            <RefreshCw aria-hidden='true' />
                        </BarIconButton>
                    ) : null}
                    <BarButton
                        ref={setFilterButton}
                        isCollapsible
                        label={t('checker.filterShort')}
                        aria-label={
                            activeFilterCount > 0 ? t('checker.openFiltersActive', { count: activeFilterCount }) : t('navigation.openFilters')
                        }
                        aria-haspopup='dialog'
                        icon={
                            <>
                                <SlidersHorizontal />
                                {activeFilterCount > 0 ? (
                                    <Badge
                                        variant='default'
                                        className='pointer-events-none absolute inset-e-0.5 top-0.5 h-3.5 min-w-3.5 justify-center px-0.5 font-semibold'>
                                        {activeFilterCount}
                                    </Badge>
                                ) : null}
                            </>
                        }
                        hasSelection={activeFilterCount > 0}
                        disabled={isLoading}
                        className='relative'
                        onClick={onOpenFilters}
                    />
                    <BarIconButton label={t('navigation.openDisplaySettings')} aria-haspopup='dialog' disabled={isLoading} onClick={onOpenSettings}>
                        <Settings aria-hidden='true' />
                    </BarIconButton>
                </div>
            </header>
            <ConditionBar
                labels={{ list: t('checker.conditionList'), remove: t.raw('checker.conditionRemove'), reset: t('checker.resetFilters') }}
                items={conditions
                    .filter(({ isApplied }) => isApplied)
                    .map(({ id, label, name, reset }) => ({ id, label, name, onRemove: () => handleRemove(reset) }))}
                onReset={handleReset}
            />
        </>
    )
}
