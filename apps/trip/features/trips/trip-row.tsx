'use client'

import { MoreHorizontalIcon, PencilIcon, SquarePenIcon, StarIcon, Trash2Icon } from 'lucide-react'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@sharpening/core/components/dropdown-menu'
import { useLocale, useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { TripDestinationView } from '@/entities/trip/trip.type'
import { TRIP_ROW_GRID_CLASS } from '@/features/trips/trip-row-grid'
import { TRIP_STATUS_TEXT_CLASS, type TripStatus } from '@/features/trips/trip-status'
import { Link } from '@/i18n/navigation'
import { countryName } from '@/shared/constant/countries'
import { cn } from '@/shared/lib/utils'
import { CellButton } from '@/shared/ui/cell-button'

export type TripRowProps = {
    tripId: string
    title: string
    eyebrow: string | null
    destination: string
    dateRangeLabel: string
    destinations: TripDestinationView[]
    routeLabel: string | null
    isFavorite: boolean
    status: TripStatus | null
    roleLabel: string
    lengthLabel: string
    scheduleCount: number
    bookingCount: number
    canEdit: boolean
    canDelete: boolean
    onDelete: () => void
    onToggleFavorite: () => void
}

const ROW_ACTION_CLASS =
    'relative z-10 bg-transparent text-muted-foreground hover:text-foreground aria-pressed:bg-transparent aria-pressed:text-foreground aria-pressed:shadow-none'

export const TripRow: FC<TripRowProps> = ({
    tripId,
    title,
    eyebrow,
    destination,
    dateRangeLabel,
    destinations,
    routeLabel,
    isFavorite,
    status,
    roleLabel,
    lengthLabel,
    scheduleCount,
    bookingCount,
    canEdit,
    canDelete,
    onDelete,
    onToggleFavorite,
}) => {
    const locale = useLocale()
    const t = useTranslations('trips.card')

    return (
        <article className={cn(TRIP_ROW_GRID_CLASS, 'relative min-h-14 bg-card transition-colors focus-within:bg-accent hover:bg-accent')}>
            <CellButton
                className={ROW_ACTION_CLASS}
                isIcon
                aria-pressed={isFavorite}
                aria-label={isFavorite ? t('favoriteRemove') : t('favoriteAdd')}
                onClick={onToggleFavorite}>
                <StarIcon className={cn(isFavorite && 'fill-current')} aria-hidden />
            </CellButton>
            <div className='flex min-w-0 flex-col gap-0.5 py-2.5 lg:pe-3'>
                {eyebrow !== null && <p className='truncate font-mono text-3xs tracking-widest text-muted-foreground uppercase'>{eyebrow}</p>}
                <Link className='min-w-0 outline-none before:absolute before:inset-0 before:content-[""]' href={`/trips/${tripId}`}>
                    <h2 className='truncate text-sm font-medium text-card-foreground'>{title}</h2>
                </Link>
                {destinations.length === 0 ? (
                    <p className='truncate text-2xs text-muted-foreground'>{destination}</p>
                ) : (
                    <ul className='flex min-w-0 flex-wrap items-center gap-x-1.5 text-2xs text-muted-foreground'>
                        {destinations.map((item, index) => (
                            <li key={`${index}-${item.countryCode}`} className='flex min-w-0 items-center gap-1'>
                                <span className='font-mono tracking-widest'>{item.countryCode}</span>
                                <span className='truncate break-keep'>{item.city ?? countryName(item.countryCode, locale)}</span>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
            <div className='flex flex-col gap-0.5 font-mono text-xs tabular-nums max-lg:col-start-2'>
                <p>{dateRangeLabel}</p>
                <p className='text-2xs text-muted-foreground'>{t('meta', { scheduleCount, bookingCount, lengthLabel })}</p>
            </div>
            <p className={cn('font-mono text-xs max-lg:col-start-2', routeLabel === null && 'hidden text-muted-foreground lg:block')}>
                {routeLabel ?? '—'}
            </p>
            <p className='flex flex-wrap items-center gap-1.5 text-xs max-lg:col-start-2 max-lg:pb-2.5'>
                {status !== null && <span className={TRIP_STATUS_TEXT_CLASS[status.tone]}>{status.label}</span>}
                <span className='text-muted-foreground'>{roleLabel}</span>
            </p>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <CellButton
                        className={cn(ROW_ACTION_CLASS, 'max-lg:col-start-3 max-lg:row-start-1')}
                        isIcon
                        aria-label={t('menuAria', { title })}>
                        <MoreHorizontalIcon aria-hidden />
                    </CellButton>
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end'>
                    <DropdownMenuItem asChild>
                        <Link href={`/trips/${tripId}`}>
                            <SquarePenIcon aria-hidden />
                            {t('open')}
                        </Link>
                    </DropdownMenuItem>
                    {canEdit && (
                        <DropdownMenuItem asChild>
                            <Link href={`/trips/${tripId}/edit`}>
                                <PencilIcon aria-hidden />
                                {t('edit')}
                            </Link>
                        </DropdownMenuItem>
                    )}
                    {canDelete && (
                        <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem className='text-destructive focus:text-destructive' onSelect={onDelete}>
                                <Trash2Icon aria-hidden />
                                {t('delete')}
                            </DropdownMenuItem>
                        </>
                    )}
                </DropdownMenuContent>
            </DropdownMenu>
        </article>
    )
}
