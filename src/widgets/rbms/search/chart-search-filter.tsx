'use client'

import { Search } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC, FormEvent } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Input } from '@sharpening/core/components/input'
import { ToggleGroup, ToggleGroupItem } from '@sharpening/core/components/toggle-group'
import { CHART_SEARCH_SORTS, type ChartSearchParams } from '@entities/rbms/chart/chart.schema'
import { updateSearchParams } from '@shared/lib/search-params'
import { BarStrip } from '@shared/ui/bar-strip'
import { FilterBar } from '@shared/ui/filter-bar'
import { OptionSelect } from '@shared/ui/option-select'
import { SegmentedControl } from '@shared/ui/segmented-control'
import {
    CHART_KEYWORD_MAX_LENGTH,
    COLUMNS_PARAM,
    DEFAULT_CHART_SORT,
    OPTIONAL_COLUMNS,
    type OptionalColumn,
    parseLevel,
    writeColumns,
} from '@widgets/rbms/search/chart-search-address'

type ChartSearchFilterProps = {
    params: ChartSearchParams
    columns: readonly OptionalColumn[]
    columnLabels: Record<OptionalColumn, string>
    summary: string
    isPending: boolean
    onChange: (changes: Partial<ChartSearchParams>) => void
}

const ALL_MODES = 'all'
const MODE_OPTIONS = [
    { value: 'BEAT_7K', label: '7K' },
    { value: 'BEAT_14K', label: '14K' },
    { value: 'BEAT_5K', label: '5K' },
]
const GROUP_CLASS = 'shrink-0 border-s-0 border-e'
const INPUT_CLASS = 'h-full rounded-none border-0 py-0 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset'

export const ChartSearchFilter: FC<ChartSearchFilterProps> = ({ params, columns, columnLabels, summary, isPending, onChange }) => {
    const t = useTranslations('browse.search')

    const { q = '', mode = ALL_MODES, level, sort = DEFAULT_CHART_SORT } = params

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        const form = new FormData(event.currentTarget)
        const readText = (name: string) => String(form.get(name) ?? '').trim()
        onChange({ q: readText('q') || undefined, level: parseLevel(readText('level')) })
    }

    return (
        <div role='group' aria-label={t('filter.label')} aria-busy={isPending || undefined} className='shrink-0'>
            <FilterBar className='h-auto flex-col overflow-visible border-b-0 xl:h-9 xl:flex-row xl:border-b'>
                <form
                    key={`${q}|${level ?? ''}`}
                    role='search'
                    onSubmit={handleSubmit}
                    className='flex h-9 min-w-0 shrink-0 items-stretch border-b border-border xl:h-auto xl:w-96 xl:border-e xl:border-b-0'>
                    <label className='relative flex min-w-0 flex-1 items-stretch'>
                        <Search
                            aria-hidden='true'
                            className='pointer-events-none absolute inset-s-3.5 inset-y-0 my-auto size-3.5 text-muted-foreground'
                        />
                        <Input
                            type='search'
                            name='q'
                            enterKeyHint='search'
                            autoComplete='off'
                            aria-label={t('filter.keywordLabel')}
                            placeholder={t('filter.keywordPlaceholder')}
                            defaultValue={q}
                            maxLength={CHART_KEYWORD_MAX_LENGTH}
                            className={`${INPUT_CLASS} ps-9.5 pe-2 text-ellipsis`}
                        />
                    </label>
                    <label className='flex shrink-0 items-stretch border-s border-border ps-3'>
                        <span className='self-center text-2xs font-medium text-muted-foreground'>{t('filter.levelLabel')}</span>
                        <Input
                            type='number'
                            name='level'
                            inputMode='numeric'
                            min={0}
                            placeholder={t('filter.all')}
                            defaultValue={level}
                            className={`${INPUT_CLASS} w-16 px-2 tabular-nums`}
                        />
                    </label>
                    <Button type='submit' variant='ghost' size='bar-sm' className='min-w-14 border-s border-border'>
                        {t('filter.submit')}
                    </Button>
                </form>
                <div className='flex min-w-0 items-stretch border-b border-border max-sm:flex-col sm:h-9 xl:h-auto xl:flex-1 xl:border-b-0'>
                    <BarStrip className='max-sm:h-9 sm:flex-1'>
                        <SegmentedControl
                            variant='flush'
                            aria-label={t('filter.modeLabel')}
                            options={[{ value: ALL_MODES, label: t('filter.all') }, ...MODE_OPTIONS]}
                            value={mode}
                            onChange={(value) => onChange({ mode: value === ALL_MODES ? undefined : value })}
                            className={GROUP_CLASS}
                        />
                        <OptionSelect
                            variant='bar'
                            aria-label={t('filter.sortLabel')}
                            options={CHART_SEARCH_SORTS.map((value) => ({ value, label: t(`sort.${value}`) }))}
                            value={sort}
                            defaultOption={DEFAULT_CHART_SORT}
                            onValueChange={(value) => onChange({ sort: value })}
                            className='max-w-44'
                        />
                        <ToggleGroup
                            type='multiple'
                            variant='flush'
                            aria-label={t('filter.columnsLabel')}
                            value={[...columns]}
                            onValueChange={(values) => updateSearchParams({ [COLUMNS_PARAM]: writeColumns(values) }, 'pushState')}
                            className={GROUP_CLASS}>
                            {OPTIONAL_COLUMNS.map((column) => (
                                <ToggleGroupItem key={column} value={column}>
                                    {columnLabels[column]}
                                </ToggleGroupItem>
                            ))}
                        </ToggleGroup>
                    </BarStrip>
                    <p className='flex shrink-0 items-center border-border px-3 text-2xs text-muted-foreground tabular-nums max-sm:h-8 max-sm:border-t sm:border-s'>
                        {summary}
                    </p>
                </div>
            </FilterBar>
        </div>
    )
}
