'use client'

import { List, Plus, RotateCcw, SearchX, Sparkles } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useLocale, useTranslations } from 'next-intl'
import { type FC, type ReactNode, useEffect, useRef, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { cn } from '@sharpening/core/lib/cn'
import { useToggleFavorite } from '@entities/trip/trip/trip-favorite.query'
import { useCreateTripFromTemplate, useDeleteTrip, useTripList } from '@entities/trip/trip/trip.query'
import type { TripSummary } from '@entities/trip/trip/trip.type'
import { PageFrame } from '@features/app-shell/page-frame'
import { TripGlobeLazy } from '@features/trip/globe/trip-globe-lazy'
import { TripListSkeleton } from '@features/trip/trip-list/trip-list-skeleton'
import { TripRow } from '@features/trip/trip-list/trip-row'
import { TripRouteFilter } from '@features/trip/trip-list/trip-route-filter'
import { type TripStatTile, TripStatTiles } from '@features/trip/trip-list/trip-stat-tiles'
import { TripStatusFilter } from '@features/trip/trip-list/trip-status-filter'
import type { TripStatusTone } from '@features/trip/trip-list/trip-status.constant'
import {
    collectGlobeRoutes,
    countOngoingTrips,
    deriveTripStatus,
    filterTripsByRoute,
    findGlobeRoute,
} from '@features/trip/trip-list/trip-summary.derive'
import { TripTableHead } from '@features/trip/trip-list/trip-table-head'
import { useToday } from '@shared/hooks/use-today'
import { Link, useRouter } from '@shared/i18n/navigation'
import { updateSearchParams } from '@shared/lib/search-params'
import { MODEL_EXAMPLE_TRIP_TEMPLATE } from '@shared/trip/constants/model-example'
import { NEW_TRIP_PATH, TRIPS_PATH } from '@shared/trip/constants/route'
import { MOTION_EASE_STANDARD, MOTION_FADE_DURATION, MOTION_STAGGER } from '@shared/trip/lib/motion'
import { FadeIn } from '@shared/trip/ui/fade-in'
import { BarButton } from '@shared/ui/bar-button'
import { ConditionBar } from '@shared/ui/condition-bar'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { EmptyState } from '@shared/ui/empty-state'
import { FilterBar } from '@shared/ui/filter-bar'
import { LineClipFrame } from '@shared/ui/line-clip-frame'
import { LoadError } from '@shared/ui/load-error'

export type TripListWidgetProps = { userId: string; initialRoute?: string | null; notice?: ReactNode }

const ROW_HIDDEN = { opacity: 0, y: 8 }
const ROW_VISIBLE = { opacity: 1, y: 0 }
const ROW_EXIT = { opacity: 0, y: -8 }
const ROW_TRANSITION = { duration: MOTION_FADE_DURATION, ease: MOTION_EASE_STANDARD }
const MAX_STAGGERED_ROWS = 8

const getRowAnimation = (index: number) => ({
    ...ROW_VISIBLE,
    transition: { ...ROW_TRANSITION, delay: Math.min(index, MAX_STAGGERED_ROWS) * MOTION_STAGGER },
})

const sumBy = (trips: readonly TripSummary[], key: 'scheduleCount' | 'bookingCount') => trips.reduce((total, trip) => total + trip[key], 0)

export const TripListWidget: FC<TripListWidgetProps> = ({ userId, initialRoute = null, notice }) => {
    const contentRef = useRef<HTMLElement>(null)
    const [deleteTarget, setDeleteTarget] = useState<TripSummary | null>(null)
    const [isDeleteOpen, setIsDeleteOpen] = useState(false)
    const [selectedRouteKey, setSelectedRouteKey] = useState(initialRoute)
    const [selectedStatus, setSelectedStatus] = useState<TripStatusTone | null>(null)

    const locale = useLocale()
    const t = useTranslations('trips')
    const tUi = useTranslations('ui')
    const router = useRouter()
    const today = useToday()
    const tripList = useTripList()
    const createFromTemplate = useCreateTripFromTemplate()
    const deleteTrip = useDeleteTrip()
    const toggleFavorite = useToggleFavorite(userId)

    const trips = tripList.data ?? []
    const isLoaded = tripList.data !== undefined
    const globeRoutes = collectGlobeRoutes(trips, locale)
    const activeRoute = findGlobeRoute(globeRoutes, selectedRouteKey)
    const activeRouteKey = activeRoute?.key ?? null
    const visibleTrips = filterTripsByRoute(trips, activeRoute).filter(
        (trip) => selectedStatus === null || deriveTripStatus(trip, today) === selectedStatus,
    )
    const tiles: TripStatTile[] = [
        { id: 'count', label: t('list.stats.count'), value: trips.length },
        { id: 'schedules', label: t('list.stats.schedules'), value: sumBy(trips, 'scheduleCount') },
        { id: 'bookings', label: t('list.stats.bookings'), value: sumBy(trips, 'bookingCount') },
        { id: 'ongoing', label: t('list.stats.ongoing'), value: countOngoingTrips(trips, today) },
    ]

    const focusContent = () => contentRef.current?.focus({ preventScroll: true })

    const handleCreateSample = () =>
        createFromTemplate.mutate(MODEL_EXAMPLE_TRIP_TEMPLATE, { onSuccess: ({ id }) => router.push(`${TRIPS_PATH}/${id}`) })

    const handleSelectRoute = (key: string) => setSelectedRouteKey(key === activeRouteKey ? null : key)

    const handleRemoveRoute = () => {
        setSelectedRouteKey(null)
        focusContent()
    }

    const handleResetFilters = () => {
        setSelectedStatus(null)
        handleRemoveRoute()
    }

    const handleRequestDelete = (trip: TripSummary) => {
        setDeleteTarget(trip)
        setIsDeleteOpen(true)
    }

    const handleConfirmDelete = async () => {
        if (deleteTarget) await deleteTrip.mutateAsync(deleteTarget)
    }

    const handleDeleteCloseFocus = (event: Event) => {
        if (visibleTrips.some(({ id }) => id === deleteTarget?.id)) return
        event.preventDefault()
        focusContent()
    }

    const renderRows = () => (
        <LineClipFrame className='border-b border-border'>
            <ul className='-mb-px flex flex-col bg-card'>
                <AnimatePresence>
                    {visibleTrips.map((trip, index) => (
                        <motion.li
                            key={trip.id}
                            layout
                            initial={ROW_HIDDEN}
                            animate={getRowAnimation(index)}
                            exit={ROW_EXIT}
                            transition={ROW_TRANSITION}>
                            <TripRow
                                trip={trip}
                                today={today}
                                onDelete={() => handleRequestDelete(trip)}
                                onToggleFavorite={() => toggleFavorite.mutate({ tripId: trip.id, isFavorite: !trip.isFavorite })}
                            />
                        </motion.li>
                    ))}
                </AnimatePresence>
            </ul>
        </LineClipFrame>
    )

    const renderContent = () => {
        if (tripList.isPending) return <TripListSkeleton label={tUi('loading')} />
        if (!isLoaded)
            return (
                <LoadError
                    variant='page'
                    title={t('error.title')}
                    description={t('error.description')}
                    retryLabel={t('error.retry')}
                    busyLabel={t('error.retrying')}
                    isRetrying={tripList.isFetching}
                    nextFocusRef={contentRef}
                    onRetry={() => tripList.refetch()}
                />
            )
        if (trips.length === 0)
            return (
                <EmptyState
                    icon={<List />}
                    title={t('empty.title')}
                    description={t('empty.description')}
                    action={
                        <Button asChild variant='outline' size='sm'>
                            <Link href={NEW_TRIP_PATH}>
                                <Plus aria-hidden='true' />
                                {t('empty.newTrip')}
                            </Link>
                        </Button>
                    }
                />
            )
        return (
            <>
                <div className={cn('grid gap-px border-b border-seam bg-seam', globeRoutes.length > 0 && 'lg:grid-cols-2')}>
                    {globeRoutes.length > 0 ? (
                        <FadeIn className='flex min-h-64 items-center justify-center bg-card p-3.5'>
                            <TripGlobeLazy
                                routes={globeRoutes}
                                variant='panel'
                                dragRotate
                                showTooltip
                                selectedKey={activeRouteKey}
                                onRouteSelect={handleSelectRoute}
                            />
                        </FadeIn>
                    ) : null}
                    <TripStatTiles tiles={tiles} className={cn(globeRoutes.length === 0 && 'lg:grid-cols-4')} />
                </div>
                {visibleTrips.length > 0 ? (
                    <div className='@container/trips flex flex-col'>
                        <TripTableHead />
                        {renderRows()}
                    </div>
                ) : (
                    <EmptyState
                        icon={<SearchX />}
                        title={t('list.filter.empty')}
                        description={t('list.filter.emptyDescription')}
                        action={
                            <Button type='button' variant='outline' size='sm' onClick={handleResetFilters}>
                                <RotateCcw aria-hidden='true' />
                                {t('list.filter.reset')}
                            </Button>
                        }
                    />
                )}
            </>
        )
    }

    useEffect(() => {
        if (isLoaded) updateSearchParams({ route: activeRouteKey })
    }, [activeRouteKey, isLoaded])

    return (
        <PageFrame
            title={t('list.title')}
            description={t('list.description')}
            end={
                <>
                    <BarButton
                        isCollapsible
                        icon={<Sparkles />}
                        label={t('list.template')}
                        isBusy={createFromTemplate.isPending}
                        busyLabel={t('list.creating')}
                        onClick={handleCreateSample}
                    />
                    <BarButton tone='primary' icon={<Plus />} label={t('list.newTrip')} href={NEW_TRIP_PATH} linkComponent={Link} />
                </>
            }
            toolbar={
                trips.length > 0 ? (
                    <>
                        <FilterBar>
                            <TripStatusFilter value={selectedStatus} onChange={setSelectedStatus} />
                            <TripRouteFilter routes={globeRoutes} value={activeRouteKey} onChange={setSelectedRouteKey} />
                        </FilterBar>
                        {activeRoute ? (
                            <ConditionBar
                                labels={{
                                    list: t('card.route'),
                                    remove: t('list.removeRouteFilter', { code: activeRoute.codeLabel }),
                                    reset: t('list.filter.reset'),
                                }}
                                items={[
                                    {
                                        id: activeRoute.key,
                                        label: activeRoute.codeLabel,
                                        name: activeRoute.codeLabel,
                                        isMono: true,
                                        onRemove: handleRemoveRoute,
                                    },
                                ]}
                                onReset={handleResetFilters}
                            />
                        ) : null}
                    </>
                ) : null
            }>
            <section ref={contentRef} tabIndex={-1} aria-label={t('list.title')} className='flex grow flex-col focus-visible:-outline-offset-1'>
                {notice}
                {renderContent()}
            </section>
            <ConfirmDialog
                open={isDeleteOpen}
                onOpenChange={setIsDeleteOpen}
                title={t('deleteDialog.title')}
                description={t('deleteDialog.description', { title: deleteTarget?.title ?? '' })}
                cancelLabel={t('deleteDialog.cancel')}
                confirmLabel={t('deleteDialog.delete')}
                pendingLabel={t('deleteDialog.deleting')}
                onConfirm={handleConfirmDelete}
                onCloseAutoFocus={handleDeleteCloseFocus}
            />
        </PageFrame>
    )
}
