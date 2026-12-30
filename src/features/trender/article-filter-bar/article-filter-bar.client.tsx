'use client'

import type { FC } from 'react'
import { UNKNOWN_SOURCE_LABEL } from '@features/trender/article-filter-bar/unknown-source-label.constant'
import { useSearchNavigation } from '@shared/hooks/use-search-navigation'
import { LANG_OPTIONS, MAX_KEYWORD_LENGTH, PERIOD_OPTIONS, type Period } from '@shared/trender/constants/article-filter'
import { type ArticleSearch, createArticleHref, parseArticleSearch } from '@shared/trender/lib/article-search'
import { BarLinkGroup } from '@shared/ui/bar-link-group'
import { BarStrip } from '@shared/ui/bar-strip'
import { FilterBar } from '@shared/ui/filter-bar'
import { OptionSelect } from '@shared/ui/option-select'
import { SearchForm } from '@shared/ui/search-form'

export type ArticleSourceOption = { value: string; label: string }

export type ArticleFilterBarProps = {
    /** Address of the list that the filters open, such as `/article`. */
    path: string
    search: Partial<ArticleSearch>
    hasLang?: boolean
    /** Leave it out to hide the sources. `null` means that they could not be read, which disables the select. */
    sources?: readonly ArticleSourceOption[] | null
}

const ALL_VALUE = ''
const ALL_PERIODS = { value: ALL_VALUE, label: '전체 기간' } as const
const ALL_SOURCES = { value: ALL_VALUE, label: '모든 소스' } as const

export const ArticleFilterBar: FC<ArticleFilterBarProps> = ({ path, search, hasLang = true, sources }) => {
    const { isPending, navigate } = useSearchNavigation()

    const { lang, period, sourceIds = [], q = '' } = search
    const source = sourceIds.join(',')
    const selectedSource = source === ALL_VALUE ? [] : [{ value: source, label: UNKNOWN_SOURCE_LABEL }]
    const sourceOptions = [ALL_SOURCES, ...(sources ?? selectedSource)]
    const hasSources = sources === null || (sources !== undefined && sources.length > 0)

    const applySearch = (changes: Partial<ArticleSearch>) => navigate(createArticleHref(path, { ...search, ...changes }))

    const handlePeriodChange = (value: Period | typeof ALL_VALUE) => applySearch({ period: value === ALL_VALUE ? undefined : value })

    const handleSourceChange = (value: string) => applySearch({ sourceIds: parseArticleSearch({ source: value }).sourceIds })

    return (
        <div aria-busy={isPending || undefined}>
            <FilterBar className='h-auto flex-col overflow-visible border-b-0 lg:h-9 lg:flex-row lg:border-b'>
                <BarStrip className='h-9 items-stretch border-b border-border lg:h-auto lg:shrink-0 lg:border-b-0'>
                    {hasLang ? (
                        <BarLinkGroup
                            label='언어'
                            value={lang}
                            className='shrink-0'
                            items={LANG_OPTIONS.map(({ value, label }) => ({
                                value,
                                label,
                                lang: value,
                                href: createArticleHref(path, { ...search, lang: value, sourceIds: [] }),
                            }))}
                        />
                    ) : null}
                    <OptionSelect
                        variant='bar'
                        aria-label='기간'
                        options={[ALL_PERIODS, ...PERIOD_OPTIONS]}
                        value={period ?? ALL_VALUE}
                        defaultOption={ALL_VALUE}
                        onValueChange={handlePeriodChange}
                    />
                    {hasSources ? (
                        <OptionSelect
                            variant='bar'
                            aria-label='소스'
                            options={sourceOptions}
                            value={source}
                            defaultOption={ALL_VALUE}
                            disabled={sources === null}
                            onValueChange={handleSourceChange}
                        />
                    ) : null}
                </BarStrip>
                <SearchForm
                    action={path}
                    name='q'
                    defaultValue={q}
                    keptParams={{ lang, period, source }}
                    maxLength={MAX_KEYWORD_LENGTH}
                    formLabel='기사 검색'
                    inputLabel='기사 제목'
                    placeholder='제목 검색'
                    submitLabel='검색'
                    className='h-9 flex-none border-b border-border lg:h-auto lg:flex-1 lg:border-b-0'
                />
            </FilterBar>
        </div>
    )
}
