'use client'

import dayjs from 'dayjs'
import { PlusIcon, SparklesIcon, XIcon } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useLocale, useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { useRouter } from '@/i18n/navigation'
import { useEffect, useState, type FC } from 'react'
import { useCreateTripFromTemplate, useToggleFavorite, useTripList } from '@/entities/trip/trip.query'
import { TripRow } from '@/features/trips/trip-row'
import { TripCardsSkeleton } from '@/features/trips/trip-cards-skeleton'
import { TripEmptyState } from '@/features/trips/trip-empty-state'
import { TripErrorState } from '@/features/trips/trip-error-state'
import { TripStatTiles, type TripStatTile } from '@/features/trips/trip-stat-tiles'
import { TripStatusFilter } from '@/features/trips/trip-status-filter'
import type { TripStatusTone } from '@/features/trips/trip-status'
import { TripTableHead } from '@/features/trips/trip-table-head'
import { MODEL_EXAMPLE_TRIP_TEMPLATE } from '@/shared/constant/template/model-example'
import { MOTION_EASE_STANDARD, MOTION_FADE_DURATION } from '@/shared/lib/motion'
import { replaceSearchParam } from '@/shared/lib/search-param'
import { formatTripDateRange } from '@/shared/lib/trip-date-range'
import { formatTripLength } from '@/shared/lib/trip-length'
import { resolveTripRouteLabel } from '@/shared/lib/trip-route-label'
import { CellButton } from '@/shared/ui/cell-button'
import { FadeIn } from '@/shared/ui/motion/fade-in'
import { PageBar } from '@/shared/ui/page-bar'
import { SubBar } from '@/shared/ui/sub-bar'
import { StaggerList } from '@/shared/ui/motion/stagger-list'
import { TripGlobeLazy } from '@/shared/ui/three/trip-globe-lazy'
import { TripDeleteDialog, type TripDeleteTarget } from '@/widgets/trips/trip-delete-dialog'
import { collectGlobeRoutes, countOngoingTrips, deriveTripStatus, filterTripsByRoute, findGlobeRoute } from '@/widgets/trips/trip-summary.derive'
import { useToday } from '@/widgets/trips/use-today'

const NEW_TRIP_PATH = '/trips/new'
const ROUTE_PARAM = 'route'
const ROW_ITEM_VARIANTS = { hidden: { opacity: 0, y: 8 }, visible: { opacity: 1, y: 0 } }
const ROW_EXIT = { opacity: 0, y: -8 }
const ROW_TRANSITION = { duration: MOTION_FADE_DURATION, ease: MOTION_EASE_STANDARD }

export type TripListWidgetProps = {
    initialRoute?: string | null
}

export const TripListWidget: FC<TripListWidgetProps> = ({ initialRoute = null }) => {
    const locale = useLocale()
    const t = useTranslations('trips')
    const [deleteTarget, setDeleteTarget] = useState<TripDeleteTarget | null>(null)
    const [selectedRouteKey, setSelectedRouteKey] = useState(initialRoute)
    const [selectedStatus, setSelectedStatus] = useState<TripStatusTone | null>(null)
    const router = useRouter()
    const today = useToday()
    const tripList = useTripList()
    const createFromTemplate = useCreateTripFromTemplate()
    const toggleFavorite = useToggleFavorite()

    const trips = tripList.data ?? []
    const globeRoutes = collectGlobeRoutes(trips, locale)
    const selectedRoute = findGlobeRoute(globeRoutes, selectedRouteKey)
    const activeRouteKey = tripList.data !== undefined && selectedRouteKey !== null && selectedRoute === null ? null : selectedRouteKey
    const activeRoute = findGlobeRoute(globeRoutes, activeRouteKey)
    const visibleTrips = filterTripsByRoute(trips, activeRoute).filter(
        (trip) => selectedStatus === null || deriveTripStatus(trip, today) === selectedStatus,
    )
    const tiles: TripStatTile[] = [
        { label: t('list.stats.count'), value: trips.length },
        { label: t('list.stats.schedules'), value: trips.reduce((total, trip) => total + trip.scheduleCount, 0) },
        { label: t('list.stats.bookings'), value: trips.reduce((total, trip) => total + trip.bookingCount, 0) },
        { label: t('list.stats.ongoing'), value: countOngoingTrips(trips, today) },
    ]

    const handleCreateSample = () =>
        createFromTemplate.mutate(MODEL_EXAMPLE_TRIP_TEMPLATE, { onSuccess: (created) => router.push(`/trips/${created.id}`) })

    const handleSelectRoute = (key: string) => setSelectedRouteKey(key === selectedRouteKey ? null : key)

    const renderRows = () => (
        <StaggerList as='ul' className='flex flex-col gap-px bg-seam'>
            <AnimatePresence>
                {visibleTrips.map((trip) => (
                    <motion.li key={trip.id} layout variants={ROW_ITEM_VARIANTS} exit={ROW_EXIT} transition={ROW_TRANSITION}>
                        <TripRow
                            tripId={trip.id}
                            title={trip.title}
                            eyebrow={trip.eyebrow}
                            destination={trip.destination}
                            dateRangeLabel={formatTripDateRange(trip, locale)}
                            destinations={trip.destinations}
                            routeLabel={resolveTripRouteLabel(trip.flights)}
                            isFavorite={trip.isFavorite}
                            status={(() => {
                                const status = deriveTripStatus(trip, today)
                                return status === null
                                    ? null
                                    : {
                                          tone: status,
                                          label:
                                              status === 'upcoming'
                                                  ? t('status.upcoming', { days: dayjs(trip.startDate).diff(dayjs(today), 'day') })
                                                  : t(`status.${status}`),
                                      }
                            })()}
                            roleLabel={t(`roles.${trip.role}`)}
                            lengthLabel={formatTripLength(
                                {
                                    startDate: trip.startDate,
                                    endDate: trip.endDate,
                                    nights: trip.customNights,
                                    days: trip.customDays,
                                },
                                locale,
                            )}
                            scheduleCount={trip.scheduleCount}
                            bookingCount={trip.bookingCount}
                            canEdit={trip.role !== 'viewer'}
                            canDelete={trip.role === 'owner'}
                            onDelete={() => setDeleteTarget({ id: trip.id, title: trip.title })}
                            onToggleFavorite={() => toggleFavorite.mutate({ tripId: trip.id, isFavorite: !trip.isFavorite })}
                        />
                    </motion.li>
                ))}
            </AnimatePresence>
        </StaggerList>
    )

    const renderTrips = () => {
        if (tripList.isPending) return <TripCardsSkeleton />
        if (tripList.isError) return <TripErrorState isRetrying={tripList.isFetching} onRetry={() => tripList.refetch()} />
        if (trips.length === 0)
            return <TripEmptyState newTripHref={NEW_TRIP_PATH} isSamplePending={createFromTemplate.isPending} onCreateSample={handleCreateSample} />
        return (
            <>
                <div className='grid gap-px bg-seam lg:grid-cols-2'>
                    <FadeIn as='section' className='flex min-h-64 items-center justify-center bg-card p-3'>
                        {globeRoutes.length > 0 ? (
                            <TripGlobeLazy
                                routes={globeRoutes}
                                variant='panel'
                                dragRotate
                                showTooltip
                                selectedKey={activeRoute?.key ?? null}
                                onRouteSelect={handleSelectRoute}
                            />
                        ) : (
                            <p className='text-center text-xs text-muted-foreground'>{t('list.globeHint')}</p>
                        )}
                    </FadeIn>
                    <TripStatTiles tiles={tiles} />
                </div>
                <TripTableHead />
                {visibleTrips.length === 0 ? (
                    <p className='bg-card p-6 text-center text-xs text-muted-foreground'>{t('list.filter.empty')}</p>
                ) : (
                    renderRows()
                )}
            </>
        )
    }

    useEffect(() => {
        if (tripList.data === undefined) return
        replaceSearchParam(ROUTE_PARAM, selectedRouteKey)
    }, [activeRouteKey, selectedRouteKey, tripList.data])

    return (
        <div className='flex flex-1 flex-col gap-px bg-seam'>
            <PageBar title={t('list.title')} description={t('list.description')}>
                <CellButton disabled={createFromTemplate.isPending} onClick={handleCreateSample}>
                    <SparklesIcon aria-hidden />
                    <span className='max-sm:sr-only'>{createFromTemplate.isPending ? t('list.creating') : t('list.template')}</span>
                </CellButton>
                <CellButton tone='primary' asChild>
                    <Link href={NEW_TRIP_PATH}>
                        <PlusIcon aria-hidden />
                        {t('list.newTrip')}
                    </Link>
                </CellButton>
            </PageBar>
            {trips.length > 0 && (
                <SubBar>
                    <TripStatusFilter value={selectedStatus} onChange={setSelectedStatus} />
                    {selectedRoute !== null && (
                        <CellButton onClick={() => handleSelectRoute(selectedRoute.key)}>
                            <XIcon aria-hidden />
                            {t('list.removeRouteFilter', { code: selectedRoute.codeLabel })}
                        </CellButton>
                    )}
                </SubBar>
            )}
            {renderTrips()}
            <div aria-hidden className='min-h-0 flex-1 bg-background' />
            <TripDeleteDialog target={deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)} />
        </div>
    )
}
