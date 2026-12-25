'use client'

import { useQuery } from '@tanstack/react-query'
import { CloudSun, Eraser } from 'lucide-react'
import { type FC, type ReactNode, useRef } from 'react'
import type { z } from 'zod'
import { Button } from '@sharpening/core/components/button'
import { forecastCacheQueryOptions, useClearForecastCache } from '@entities/gumyo/weather/weather.query'
import { type CachedForecast, FORECAST_KINDS } from '@entities/gumyo/weather/weather.schema'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { ListToggleGroup } from '@features/gumyo/list-toolbar/list-toggle-group'
import { ListToolbar } from '@features/gumyo/list-toolbar/list-toolbar'
import { ResourceTable } from '@features/gumyo/resource-table/resource-table'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { StatusBadge } from '@features/gumyo/status-badge/status-badge'
import { createListSearch } from '@shared/gumyo/lib/list-query'
import { BarButton } from '@shared/ui/bar-button'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { formatCount } from '@shared/ui/format-count'
import { RatioText } from '@shared/ui/ratio-text'
import { Timestamp } from '@shared/ui/timestamp'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'
import type { weatherCacheListSchema } from '@widgets/gumyo/weather-admin/weather-cache-query'

export type WeatherCacheListProps = {
    query: z.output<typeof weatherCacheListSchema>
    /** Whether the viewer has `weather:delete`. */
    canClear: boolean
}

const PATHNAME = '/admin/weather/cache'
const KIND_LABEL = {
    'current': '지금',
    'ultra-short': '초단기',
    'short-term': '단기',
} as const satisfies Record<CachedForecast['kind'], string>
const KIND_OPTIONS = FORECAST_KINDS.map((kind) => ({ value: kind, label: KIND_LABEL[kind] }))
const BASE_TIME_PATTERN = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})$/

const toBaseInstant = ({ baseDate, baseTime }: Pick<CachedForecast, 'baseDate' | 'baseTime'>) =>
    `${baseDate}${baseTime}`.replace(BASE_TIME_PATTERN, '$1-$2-$3T$4:$5:00+09:00')

export const WeatherCacheList: FC<WeatherCacheListProps> = ({ query, canClear }) => {
    const contentRef = useRef<HTMLDivElement>(null)

    const { data, dataUpdatedAt, isError, refetch } = useQuery(forecastCacheQueryOptions())
    const { mutate: clearGrid, isPending: isClearingGrid } = useClearForecastCache()
    const { mutateAsync: clearAll } = useClearForecastCache()

    const address = { pathname: PATHNAME, query }
    const entries = data?.entries
    const rows = entries?.filter(({ kind }) => query.kind === undefined || kind === query.kind)

    const focusTable = () => contentRef.current?.querySelector<HTMLElement>('[data-slot=resource-table]')?.focus()

    const handleClearGrid = ({ nx, ny }: CachedForecast) => {
        if (!isClearingGrid) clearGrid({ nx, ny }, { onSuccess: focusTable })
    }

    const handleClearAll = async () => {
        try {
            await clearAll({})
            return true
        } catch {
            return false
        }
    }

    const renderDimmed = ({ expiresAt }: CachedForecast, content: ReactNode) => (
        <span className={Date.parse(expiresAt) <= dataUpdatedAt ? 'opacity-50' : undefined}>{content}</span>
    )

    const clearColumn: ResourceTableColumn<CachedForecast> = {
        key: 'clear',
        label: '비우기',
        isPriority: true,
        className: 'w-16 px-0! text-center',
        render: (forecast) => (
            <Button
                variant='ghost'
                size='bar-icon'
                aria-label={`격자 ${forecast.nx}, ${forecast.ny} 비우기`}
                aria-disabled={isClearingGrid || undefined}
                onClick={() => handleClearGrid(forecast)}
                className='w-10 text-muted-foreground hover:text-foreground aria-disabled:opacity-40'>
                <Eraser aria-hidden='true' />
            </Button>
        ),
    }
    const columns: readonly ResourceTableColumn<CachedForecast>[] = [
        { key: 'kind', label: '종류', isPriority: true, render: (forecast) => renderDimmed(forecast, KIND_LABEL[forecast.kind]) },
        {
            key: 'grid',
            label: '격자',
            isPriority: true,
            render: (forecast) => renderDimmed(forecast, <span className='font-mono text-2xs tabular-nums'>{`${forecast.nx}, ${forecast.ny}`}</span>),
        },
        { key: 'base', label: '발표 시각', render: (forecast) => renderDimmed(forecast, <Timestamp value={toBaseInstant(forecast)} />) },
        {
            key: 'expiresAt',
            label: '만료',
            render: (forecast) =>
                renderDimmed(
                    forecast,
                    <>
                        <Timestamp value={forecast.expiresAt} />
                        {Date.parse(forecast.expiresAt) <= dataUpdatedAt ? <span className='ms-1.5 text-2xs'>지남</span> : null}
                    </>,
                ),
        },
        {
            key: 'noData',
            label: '자료',
            render: (forecast) => (forecast.isNoData ? renderDimmed(forecast, <StatusBadge tone='warning' label='자료 없음' />) : null),
        },
        ...(canClear ? [clearColumn] : []),
    ]

    return (
        <ConsolePage
            title='예보 캐시'
            scrollKey={createListSearch(query)}
            count={data ? <RatioText value={data.entries.length} total={data.capacity} /> : undefined}
            end={
                canClear ? (
                    <ConfirmDialog
                        trigger={<BarButton label='모두 비우기' isBlocked={!entries?.length} />}
                        title='예보 캐시를 모두 비울까요?'
                        description={`종류와 관계없이 저장된 예보 ${formatCount(entries?.length ?? 0)}개를 지웁니다. 다음 요청부터 기상청에서 다시 읽습니다.`}
                        cancelLabel='취소'
                        confirmLabel='모두 비우기'
                        onConfirm={handleClearAll}
                    />
                ) : undefined
            }
            toolbar={
                <ListToolbar
                    {...address}
                    label='예보 캐시'
                    conditions={query.kind ? [{ name: '종류', value: KIND_LABEL[query.kind], params: ['kind'] }] : []}>
                    <ListToggleGroup {...address} label='종류' param='kind' allLabel='전체' options={KIND_OPTIONS} />
                </ListToolbar>
            }
            bottom={<ListFooter {...address} pagination={rows && { total: rows.length }} hasFailed={isError} />}>
            <div ref={contentRef} className='flex grow flex-col'>
                <ResourceTable
                    {...address}
                    label='예보 캐시 목록'
                    columns={columns}
                    rows={rows}
                    getRowId={({ kind, nx, ny, baseDate, baseTime }) => [kind, nx, ny, baseDate, baseTime].join(':')}
                    getRowName={({ kind, nx, ny }) => `${KIND_LABEL[kind]} ${nx}, ${ny}`}
                    empty={{ title: '저장된 예보가 없습니다', description: '서버를 다시 켜면 비워집니다.', icon: <CloudSun /> }}
                    hasFailed={isError}
                    onRetry={() => refetch()}
                />
            </div>
        </ConsolePage>
    )
}
