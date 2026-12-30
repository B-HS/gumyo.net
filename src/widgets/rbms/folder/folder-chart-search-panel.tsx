'use client'

import { useQuery } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, type Ref, useId, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Input } from '@sharpening/core/components/input'
import { cn } from '@sharpening/core/lib/cn'
import { chartSearchQueryOptions } from '@entities/rbms/chart/chart.query-options'
import { type FolderItem, isFolderMd5 } from '@entities/rbms/folder/folder.schema'
import { ChartSearchResultRow } from '@features/rbms/folder/chart-search-result-row'
import { useDebounce } from '@shared/hooks/use-debounce'
import { RowList } from '@shared/ui/row-list'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { useFolderTable } from '@widgets/rbms/folder/use-folder-table'

export type FoundChart = Pick<FolderItem, 'md5' | 'sha256' | 'title' | 'artist'>

type FolderChartSearchPanelProps = {
    inputRef?: Ref<HTMLInputElement>
    presentMd5s: ReadonlySet<string>
    isFull: boolean
    getLevelLabel: (md5: string) => string | undefined
    onAdd: (chart: FoundChart) => void
    className?: string
}

const SEARCH_DEBOUNCE_MS = 300
const SEARCH_MIN_LENGTH = 2
const MD5_PREFIX_MIN_LENGTH = 6
const TABLE_RESULT_LIMIT = 50
const SERVER_RESULT_LIMIT = 30
const HEX_PATTERN = /^[0-9a-f]+$/
const STATUS_SEPARATOR = ' · '

const normalizeText = (value: string) => value.normalize('NFKC').toLowerCase()

/** Finds charts in the table and among those that the server knows. When one of the two cannot be read, the other still shows and the panel says so. */
export const FolderChartSearchPanel: FC<FolderChartSearchPanelProps> = ({ inputRef, presentMd5s, isFull, getLevelLabel, onAdd, className }) => {
    const [query, setQuery] = useState('')
    const [lastAddedTitle, setLastAddedTitle] = useState('')

    const inputId = useId()
    const t = useTranslations('browse.folder.search')
    const trimmedQuery = query.trim()
    const searchedQuery = useDebounce(trimmedQuery, SEARCH_DEBOUNCE_MS)
    const needle = normalizeText(searchedQuery)
    const isSearchable = needle.length >= SEARCH_MIN_LENGTH
    const isMd5Prefix = needle.length >= MD5_PREFIX_MIN_LENGTH && HEX_PATTERN.test(needle)
    const table = useFolderTable(isSearchable)
    const server = useQuery({
        ...chartSearchQueryOptions({ q: searchedQuery, page: 1, limit: SERVER_RESULT_LIMIT }),
        enabled: isSearchable,
    })

    const tableMatches = isSearchable
        ? (table.data?.levels ?? [])
              .flatMap(({ entries }) => entries)
              .filter(
                  ({ md5, title, artist }) =>
                      (isMd5Prefix && md5.startsWith(needle)) || normalizeText(title).includes(needle) || normalizeText(artist).includes(needle),
              )
        : []
    const tableHits = tableMatches.slice(0, TABLE_RESULT_LIMIT)
    const isTruncated = tableMatches.length > TABLE_RESULT_LIMIT
    const tableMd5s = new Set(tableHits.map(({ md5 }) => md5))
    const serverByMd5 = new Map((server.data?.data ?? []).filter(({ md5 }) => isFolderMd5(md5)).map((chart) => [chart.md5, chart]))
    const results = [
        ...tableHits.map(({ md5, title, artist }) => ({
            md5,
            sha256: serverByMd5.get(md5)?.sha256 ?? '',
            title,
            artist,
            isKnownToServer: serverByMd5.has(md5),
        })),
        ...[...serverByMd5.values()]
            .filter(({ md5 }) => !tableMd5s.has(md5))
            .map(({ md5, sha256, title, artist }) => ({ md5, sha256, title, artist, isKnownToServer: true })),
    ]

    const isTableFailed = isSearchable && table.isLoadingError
    const isServerFailed = isSearchable && server.isLoadingError
    const isServerSearching = isSearchable && server.isFetching
    const isSearching = isServerSearching || (isSearchable && table.isLoading) || trimmedQuery !== searchedQuery

    const getFailureText = () => {
        if (isTableFailed && isServerFailed) return t('loadError')
        if (isServerFailed) return t('serverError')
        return isTableFailed ? t('tableError') : null
    }

    const getStatusText = () => {
        if (!isSearchable) return t('hint')
        if (results.length === 0) {
            if (isSearching) return t('searching')
            return isTableFailed && isServerFailed ? '' : t('none')
        }
        return [
            isTruncated ? t('countAtLeast', { count: results.length }) : t('count', { count: results.length }),
            isTruncated && t('narrowHint'),
            isServerSearching && t('searchingServer'),
        ]
            .filter((part) => typeof part === 'string')
            .join(STATUS_SEPARATOR)
    }

    const failureText = getFailureText()

    const handleRetry = () => {
        if (isTableFailed) void table.refetch()
        if (isServerFailed) void server.refetch()
    }

    const handleAdd = ({ md5, sha256, title, artist }: FoundChart) => {
        onAdd({ md5, sha256, title, artist })
        setLastAddedTitle(title || md5)
    }

    return (
        <div data-slot='folder-chart-search' className={cn('flex min-h-0 min-w-0 flex-col', className)}>
            <div className='flex flex-col gap-2 border-b border-border p-3.5'>
                <label htmlFor={inputId} className='sr-only'>
                    {t('label')}
                </label>
                <div className='relative'>
                    <Search
                        aria-hidden='true'
                        className='pointer-events-none absolute inset-s-2.5 inset-y-0 my-auto size-3.5 text-muted-foreground'
                    />
                    <Input
                        ref={inputRef}
                        id={inputId}
                        type='search'
                        autoComplete='off'
                        enterKeyHint='search'
                        placeholder={t('placeholder')}
                        className='ps-8'
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                    />
                </div>
                <p aria-live='polite' className='text-2xs leading-relaxed text-muted-foreground tabular-nums'>
                    {getStatusText()}
                    {lastAddedTitle ? <span className='sr-only'>. {t('addedAnnouncement', { title: lastAddedTitle })}</span> : null}
                </p>
                {isFull ? <p className='text-2xs leading-relaxed text-destructive'>{t('full')}</p> : null}
                {failureText === null ? null : (
                    <p role='alert' className='text-2xs leading-relaxed text-destructive'>
                        {failureText}{' '}
                        <Button type='button' variant='link' className='text-2xs' onClick={handleRetry}>
                            {t('retry')}
                        </Button>
                    </p>
                )}
            </div>
            {results.length > 0 ? (
                <ScrollFrame className='flex-1' contentClassName='flex flex-col'>
                    <RowList label={t('resultsLabel')} className='grow-0'>
                        {results.map(({ isKnownToServer, ...chart }) => (
                            <ChartSearchResultRow
                                key={chart.md5}
                                md5={chart.md5}
                                title={chart.title}
                                artist={chart.artist}
                                levelLabel={getLevelLabel(chart.md5)}
                                isKnownToServer={isKnownToServer}
                                isAdded={presentMd5s.has(chart.md5)}
                                isAddDisabled={isFull}
                                onAdd={() => handleAdd(chart)}
                            />
                        ))}
                    </RowList>
                </ScrollFrame>
            ) : null}
        </div>
    )
}
