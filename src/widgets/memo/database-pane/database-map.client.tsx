'use client'

import { MapPin as PinIcon, MapPinOff, ZoomIn } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { MemoSource, MemoView, OptionColor } from '@entities/memo/database/database.schema'
import { findPlaceProperty, fitMap, gatherPins, listPlacedRows, type MapPin as Pin, type MapView, MAX_ZOOM } from '@entities/memo/database/map'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { ROW_COLOR_CLASS } from '@features/memo/database-view/row-color.constant'
import { MapCanvas } from '@features/memo/map/map-canvas'
import { MapPin } from '@features/memo/map/map-pin'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { ActionMenu } from '@shared/ui/action-menu'
import { EmptyState } from '@shared/ui/empty-state'

type DatabaseMapProps = {
    source: MemoSource
    view: MemoView
    rows: readonly MemoPage[]
    openedRowId: string | null
    getRowHref: (rowId: string) => string
    findColor: (row: MemoPage) => OptionColor | null
}

const HEIGHT_CLASS = { small: 'min-h-64', medium: 'min-h-80', large: 'min-h-120' } as const
const PIN_CLASS =
    'flex h-7 max-w-40 items-center gap-1.5 border border-border bg-card px-2 text-2xs font-medium outline-none hover:border-foreground/40 focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring'
/** How closely the map looks at rows that stand together. */
const GATHERED_PX = 480

/** The rows of a view where they are. Those that would lie over each other share a pin. */
export const DatabaseMap: FC<DatabaseMapProps> = ({ source, view, rows, openedRowId, getRowHref, findColor }) => {
    const t = useTranslations('memo')
    const getName = usePageName()

    const property = findPlaceProperty(source, view)
    if (property === null) return <EmptyState title={t('map.noPlaceTitle')} description={t('map.noPlaceDescription')} icon={<MapPinOff />} />

    const placed = listPlacedRows(rows, property)
    const missingCount = rows.length - placed.length

    const renderPin = (pin: Pin, mapView: MapView, onViewChange: (next: MapView) => void) => {
        const [first, ...others] = pin.rows
        if (first === undefined) return null
        const { page, place } = first
        const color = findColor(page)
        if (others.length === 0)
            return (
                <MapPin key={page.id} x={pin.x} y={pin.y} isStrong={page.id === openedRowId}>
                    <MemoLink
                        href={getRowHref(page.id)}
                        draggable={false}
                        title={place.name}
                        aria-current={page.id === openedRowId ? 'true' : undefined}
                        onPointerDown={(event) => event.stopPropagation()}
                        className={cn(PIN_CLASS, color !== null && ROW_COLOR_CLASS[color], page.id === openedRowId && 'border-foreground')}>
                        <PinIcon aria-hidden='true' className='size-3 shrink-0 text-muted-foreground' />
                        <span className='truncate leading-normal'>{getName(page)}</span>
                    </MemoLink>
                </MapPin>
            )

        const closer = fitMap(
            pin.rows.map((row) => row.place),
            { width: GATHERED_PX, height: GATHERED_PX },
        )
        const canApproach = mapView.zoom < MAX_ZOOM
        return (
            <MapPin key={page.id} x={pin.x} y={pin.y}>
                <div onPointerDown={(event) => event.stopPropagation()} className='flex'>
                    <ActionMenu
                        align='center'
                        linkComponent={MemoLink}
                        contentClassName='max-h-72 overflow-y-auto'
                        trigger={
                            <button type='button' className={cn(PIN_CLASS, 'bg-foreground text-background hover:bg-foreground/85')}>
                                <span className='truncate leading-normal tabular-nums'>{t('map.gathered', { count: pin.rows.length })}</span>
                            </button>
                        }
                        items={[
                            ...(canApproach
                                ? [
                                      {
                                          key: 'approach',
                                          label: t('map.approach'),
                                          icon: <ZoomIn />,
                                          onSelect: () => onViewChange({ ...closer, zoom: Math.max(closer.zoom, mapView.zoom + 1) }),
                                      },
                                  ]
                                : []),
                            ...pin.rows.map((row) => ({
                                key: row.page.id,
                                label: getName(row.page),
                                icon: <PinIcon />,
                                href: getRowHref(row.page.id),
                            })),
                        ]}
                    />
                </div>
            </MapPin>
        )
    }

    return (
        <div className={cn('flex flex-1 flex-col', HEIGHT_CLASS[view.config.map?.height ?? 'medium'])}>
            <MapCanvas
                key={`${view.id} ${property.id}`}
                label={t('database.viewType.map')}
                positions={placed.map(({ place }) => place)}
                isWheelFree={view.blockId === null}
                className='flex-1'
                renderPins={(mapView, onViewChange) => gatherPins(placed, mapView).map((pin) => renderPin(pin, mapView, onViewChange))}
            />
            {missingCount === 0 ? null : (
                <p className='shrink-0 border-t border-border bg-card px-4 py-2 text-2xs leading-4 text-muted-foreground md:px-5'>
                    {t('map.without', { count: missingCount })}
                </p>
            )}
        </div>
    )
}
