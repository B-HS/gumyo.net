'use client'

import { ChevronsDownUp, ChevronsUpDown, Search, SlidersHorizontal } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useRef, useState } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { Button } from '@sharpening/core/components/button'
import { Input } from '@sharpening/core/components/input'
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@sharpening/core/components/sheet'
import { TableFilterFields, type TableFilterFieldsProps } from '@features/rbms/table/table-filter-fields'
import { useKeyboardShortcut } from '@shared/hooks/use-keyboard-shortcut'
import { BarButton } from '@shared/ui/bar-button'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { BarStrip } from '@shared/ui/bar-strip'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

type TableFilterBarProps = {
    searchText: string
    fields: Omit<TableFilterFieldsProps, 'layout'>
    activeFilterCount: number
    shownCount: number
    totalCount: number
    isEveryLevelFolded: boolean
    hasLevels: boolean
    onSearchChange: (searchText: string) => void
    onReset: () => void
    onToggleLevels: () => void
}

const SEARCH_SHORTCUT_KEY = '/'

/** Search and filters of a difficulty table. Where the bar has no room for the filters, they are in a sheet. Everything applies at once. */
export const TableFilterBar: FC<TableFilterBarProps> = ({
    searchText,
    fields,
    activeFilterCount,
    shownCount,
    totalCount,
    isEveryLevelFolded,
    hasLevels,
    onSearchChange,
    onReset,
    onToggleLevels,
}) => {
    const searchRef = useRef<HTMLInputElement>(null)
    const [isSheetOpen, setIsSheetOpen] = useState(false)
    const t = useTranslations('browse.table.workspace')

    const hasNarrowing = activeFilterCount > 0 || searchText.trim() !== ''
    const shownText = t('shownOfTotal', { shown: shownCount, total: totalCount })
    const FoldIcon = isEveryLevelFolded ? ChevronsUpDown : ChevronsDownUp

    useKeyboardShortcut([{ key: SEARCH_SHORTCUT_KEY, isIgnoredInOverlay: true, onTrigger: () => searchRef.current?.focus() }])

    return (
        <div
            role='search'
            aria-label={t('searchLabel')}
            data-slot='table-filter-bar'
            className='@container/filter flex h-9 min-w-0 shrink-0 items-stretch border-b border-border bg-card'>
            <BarStrip className='flex-1'>
                <div className='relative flex min-w-0 flex-1 items-stretch @5xl/filter:min-w-36 @5xl/filter:border-e @5xl/filter:border-border'>
                    <Search
                        aria-hidden='true'
                        className='pointer-events-none absolute inset-s-3.5 inset-y-0 my-auto size-3.5 text-muted-foreground'
                    />
                    <Input
                        ref={searchRef}
                        type='search'
                        value={searchText}
                        enterKeyHint='search'
                        autoComplete='off'
                        placeholder={t('searchPlaceholder')}
                        aria-label={t('searchAria')}
                        aria-keyshortcuts={SEARCH_SHORTCUT_KEY}
                        onChange={(event) => onSearchChange(event.target.value)}
                        className='h-full appearance-none rounded-none border-0 py-0 ps-9.5 pe-2 text-ellipsis focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset'
                    />
                </div>
                <div className='hidden shrink-0 items-stretch @5xl/filter:flex'>
                    <TableFilterFields layout='inline' {...fields} />
                </div>
            </BarStrip>
            <span role='status' className='flex shrink-0 items-center px-2.5 text-2xs text-muted-foreground tabular-nums'>
                {hasNarrowing ? shownText : t('chartCount', { count: totalCount })}
            </span>
            {hasNarrowing ? <BarButton label={t('reset')} onClick={onReset} className='@max-5xl/filter:hidden' /> : null}
            <BarButton
                label={t('filter')}
                aria-label={activeFilterCount > 0 ? `${t('filter')}, ${t('filtersApplied', { count: activeFilterCount })}` : t('filter')}
                aria-haspopup='dialog'
                icon={<SlidersHorizontal />}
                trailing={activeFilterCount > 0 ? <Badge className='h-4 min-w-4 justify-center px-1 tabular-nums'>{activeFilterCount}</Badge> : null}
                hasSelection={activeFilterCount > 0}
                onClick={() => setIsSheetOpen(true)}
                className='@5xl/filter:hidden'
            />
            <BarIconButton label={isEveryLevelFolded ? t('expandAll') : t('collapseAll')} disabled={!hasLevels} onClick={onToggleLevels}>
                <FoldIcon aria-hidden='true' />
            </BarIconButton>
            <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
                <SheetContent side='bottom' data-slot='table-filter-sheet'>
                    <SheetHeader>
                        <SheetTitle>{t('filter')}</SheetTitle>
                        <SheetDescription>{t('filterDescription')}</SheetDescription>
                    </SheetHeader>
                    <ScrollFrame contentClassName='p-4'>
                        <TableFilterFields layout='stacked' {...fields} />
                    </ScrollFrame>
                    <SheetFooter className='justify-between'>
                        <span className='text-xs text-muted-foreground tabular-nums'>{shownText}</span>
                        <div className='flex gap-2'>
                            <Button type='button' variant='ghost' size='sm' disabled={!hasNarrowing} onClick={onReset}>
                                {t('reset')}
                            </Button>
                            <Button type='button' size='sm' onClick={() => setIsSheetOpen(false)}>
                                {t('showResults')}
                            </Button>
                        </div>
                    </SheetFooter>
                </SheetContent>
            </Sheet>
        </div>
    )
}
