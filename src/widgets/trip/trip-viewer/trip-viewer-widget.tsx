'use client'

import { CalendarX2, EyeOff, Pencil, Printer, RotateCcw } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useLocale, useTranslations } from 'next-intl'
import dynamic from 'next/dynamic'
import { useSearchParams } from 'next/navigation'
import { type FC, type PropsWithChildren, useEffect, useRef, useState } from 'react'
import { Alert, AlertDescription } from '@sharpening/core/components/alert'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@sharpening/core/components/tabs'
import { Toggle } from '@sharpening/core/components/toggle'
import { useTripDetail, useUpdateShareSettings } from '@entities/trip/trip/trip.query'
import { canEdit, canManage } from '@entities/trip/trip/trip.role'
import type { PublicTrip, TripDayDetail } from '@entities/trip/trip/trip.type'
import {
    useResetDayChecks,
    useSaveDayMemo,
    useToggleBookingCheck,
    useToggleScheduleCheck,
    useTripUserState,
} from '@entities/trip/user-state/user-state.query'
import { PageFrame } from '@features/app-shell/page-frame'
import { BookingsPanel } from '@features/trip/trip-viewer/bookings-panel'
import { DayPanel } from '@features/trip/trip-viewer/day-panel'
import { DayPicker } from '@features/trip/trip-viewer/day-picker'
import { DayReference } from '@features/trip/trip-viewer/day-reference'
import { InfoPanel } from '@features/trip/trip-viewer/info-panel'
import { TripLegend } from '@features/trip/trip-viewer/legend'
import { TripFooter } from '@features/trip/trip-viewer/trip-footer'
import { TripSidebar } from '@features/trip/trip-viewer/trip-sidebar'
import { TripViewerSkeleton } from '@features/trip/trip-viewer/trip-viewer-skeleton'
import { TripVisibilityToggle } from '@features/trip/trip-viewer/trip-visibility-toggle'
import { useDayMemo } from '@features/trip/trip-viewer/use-day-memo'
import { useToday } from '@shared/hooks/use-today'
import { Link } from '@shared/i18n/navigation'
import { updateSearchParams } from '@shared/lib/search-params'
import type { AiProvider } from '@shared/trip/constants/ai'
import { TRIPS_PATH } from '@shared/trip/constants/route'
import { TRIP_VIEWS, type TripView } from '@shared/trip/constants/trip'
import { formatTripDateRange } from '@shared/trip/lib/format-trip-date'
import { FADE } from '@shared/trip/lib/motion'
import { translateError } from '@shared/trip/lib/translate-error'
import { formatTripLength } from '@shared/trip/lib/trip-length'
import { BarButton } from '@shared/ui/bar-button'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { EmptyState } from '@shared/ui/empty-state'
import { LoadError } from '@shared/ui/load-error'
import { shouldRenderAiAssistant, type TripViewerMode } from '@widgets/trip/trip-viewer/ai-entrypoint'

export type TripViewerWidgetProps = PropsWithChildren<{
    mode: TripViewerMode
    printHref: string
    /** Public address of the trip storage. Only its images get an optimized thumbnail. */
    storageBaseUrl: string | null
    /** Needed for a member. The trip is read from the query cache. */
    tripId?: string
    /** Needed for a shared trip, which has no query of its own. */
    initialTrip?: PublicTrip
    isAiEnabled?: boolean
    /** Providers that the user has saved a key for. Pass the names only, never the keys. */
    configuredProviders?: readonly AiProvider[]
}>

const DEFAULT_VIEW: TripView = 'itinerary'
const FIRST_DAY_INDEX = 0
const FIRST_DAY_ORDINAL = 1
const DAY_PANEL_ID = 'trip-day-panel'
const VIEW_PARAM = 'view'
const DAY_PARAM = 'day'
const NO_IDS: readonly string[] = []

const AiAssistant = dynamic(() => import('@widgets/trip/ai-assistant/ai-assistant').then((module) => module.AiAssistant))

const findView = (value: string | null) => TRIP_VIEWS.find((view) => view === value)

const findDayIndex = (value: string | null, dayCount: number) => {
    const ordinal = Number.parseInt(value ?? '', 10)
    return ordinal >= FIRST_DAY_ORDINAL && ordinal <= dayCount ? ordinal - FIRST_DAY_ORDINAL : null
}

const findTodayIndex = (days: readonly TripDayDetail[], today: string | null) =>
    today === null
        ? FIRST_DAY_INDEX
        : Math.max(
              days.findIndex(({ date }) => date >= today),
              FIRST_DAY_INDEX,
          )

/**
 * Screen of one trip. A member can check, write memos and use the AI section, and the address keeps the view and the day.
 * A shared trip is read-only and leaves the address alone. `children` is drawn above the content of the trip.
 */
export const TripViewerWidget: FC<TripViewerWidgetProps> = ({
    mode,
    printHref,
    storageBaseUrl,
    tripId = '',
    initialTrip,
    isAiEnabled = false,
    configuredProviders = [],
    children,
}) => {
    const frameRef = useRef<HTMLDivElement>(null)
    const activeTriggerRef = useRef<HTMLButtonElement>(null)

    const locale = useLocale()
    const t = useTranslations()
    const searchParams = useSearchParams()
    const today = useToday()
    const [selectedView, setSelectedView] = useState<TripView | null>(null)
    const [selectedDayIndex, setSelectedDayIndex] = useState<number | null>(null)
    const [hiddenCompletedDayIds, setHiddenCompletedDayIds] = useState<readonly string[]>(NO_IDS)

    const detailQuery = useTripDetail(tripId)
    const userStateQuery = useTripUserState(tripId)
    const toggleScheduleCheck = useToggleScheduleCheck(tripId)
    const toggleBookingCheck = useToggleBookingCheck(tripId)
    const resetDayChecks = useResetDayChecks(tripId)
    const saveDayMemo = useSaveDayMemo(tripId)
    const updateShareSettings = useUpdateShareSettings(tripId)

    const isMember = mode === 'member'
    const trip = isMember ? detailQuery.data : initialTrip
    const viewerRole = isMember ? (detailQuery.data?.viewerRole ?? null) : null
    const userState = isMember ? userStateQuery.data : undefined
    const hasTrip = trip !== undefined

    const days = trip?.days ?? []
    const checkedScheduleIds = userState?.scheduleCheckedIds ?? NO_IDS
    const checkedScheduleSet = new Set(checkedScheduleIds)
    const countCompleted = (day: TripDayDetail) => day.scheduleItems.filter(({ id }) => checkedScheduleSet.has(id)).length
    const scheduleCount = days.reduce((total, day) => total + day.scheduleItems.length, 0)
    const completedScheduleCount = days.reduce((total, day) => total + countCompleted(day), 0)

    const linkedView = isMember ? findView(searchParams.get(VIEW_PARAM)) : undefined
    const linkedDayIndex = isMember ? findDayIndex(searchParams.get(DAY_PARAM), days.length) : null
    const activeView = selectedView ?? linkedView ?? DEFAULT_VIEW
    const isItinerary = activeView === 'itinerary'
    const activeDayIndex = Math.min(selectedDayIndex ?? linkedDayIndex ?? findTodayIndex(days, today), Math.max(days.length - 1, FIRST_DAY_INDEX))
    const activeDay = days[activeDayIndex] ?? null
    const isHideCompleted = activeDay !== null && hiddenCompletedDayIds.includes(activeDay.id)

    const { getMemo, handleMemoChange } = useDayMemo({
        activeDayId: activeDay?.id ?? null,
        memos: userState?.memos,
        onSave: saveDayMemo.mutateAsync,
    })

    const handleSelectView = (value: string) => {
        const view = findView(value)
        if (!view) return

        setSelectedView(view)
        if (isMember) updateSearchParams({ [VIEW_PARAM]: view })
    }

    const handleSelectDay = (dayIndex: number) => {
        setSelectedDayIndex(dayIndex)
        if (isMember) updateSearchParams({ [DAY_PARAM]: String(dayIndex + FIRST_DAY_ORDINAL) })
    }

    const handleHideCompletedChange = (dayId: string, isHidden: boolean) =>
        setHiddenCompletedDayIds((previous) => (isHidden ? [...previous, dayId] : previous.filter((id) => id !== dayId)))

    const renderToolbar = () => (
        <div className='flex h-9 shrink-0 items-stretch border-b border-border bg-card'>
            <TabsList aria-label={t('tripViewer.viewTabsAria')} className='h-auto min-w-0 flex-1 border-b-0'>
                {TRIP_VIEWS.map((view) => (
                    <TabsTrigger key={view} ref={view === activeView ? activeTriggerRef : null} value={view}>
                        {t(`tripViewer.views.${view}`)}
                    </TabsTrigger>
                ))}
            </TabsList>
            {isMember && isItinerary && activeDay ? (
                <>
                    <div className='flex shrink-0 items-stretch border-s border-border'>
                        <Toggle
                            size='bar'
                            variant='default'
                            className='px-2.5 text-2xs'
                            aria-label={t('tripViewer.hideCompleted')}
                            pressed={isHideCompleted}
                            onPressedChange={(isPressed) => handleHideCompletedChange(activeDay.id, isPressed)}>
                            <EyeOff aria-hidden='true' />
                            <span className='max-sm:hidden'>{t('tripViewer.hideCompleted')}</span>
                        </Toggle>
                    </div>
                    <ConfirmDialog
                        trigger={<BarButton isCollapsible icon={<RotateCcw />} label={t('tripViewer.resetChecks')} />}
                        title={t('tripViewer.resetTitle')}
                        description={t('tripViewer.resetDescription', { title: activeDay.title || t('tripViewer.defaultDayTitle') })}
                        cancelLabel={t('tripViewer.cancel')}
                        confirmLabel={t('tripViewer.reset')}
                        onConfirm={() => resetDayChecks.mutate({ dayId: activeDay.id, scheduleItemIds: activeDay.scheduleItems.map(({ id }) => id) })}
                    />
                </>
            ) : null}
        </div>
    )

    const renderItinerary = () =>
        activeDay && trip ? (
            <DayPanel
                day={activeDay}
                scheduleKinds={trip.scheduleKinds}
                dayIndex={activeDayIndex}
                panelId={DAY_PANEL_ID}
                checkedItemIds={checkedScheduleIds}
                isHideCompleted={isHideCompleted}
                isCheckable={isMember}
                memo={isMember ? getMemo(activeDay.id) : undefined}
                onToggleItem={(itemId, checked) => toggleScheduleCheck.mutate({ itemId, checked })}
                onMemoChange={(content) => handleMemoChange(activeDay.id, content)}
            />
        ) : (
            <EmptyState icon={<CalendarX2 />} title={t('tripViewer.noDays')} className='border-b border-border' />
        )

    const renderTrip = (shownTrip: PublicTrip) => (
        <>
            {children}
            {isMember ? null : (
                <Alert role='note' variant='info' className='rounded-none border-e-0 border-t-0 bg-card px-3.5 py-2'>
                    <AlertDescription>{t('tripViewer.publicNotice')}</AlertDescription>
                </Alert>
            )}
            {isMember && userStateQuery.isError && !userState ? (
                <LoadError
                    title={translateError(t, userStateQuery.error)}
                    description={t('common.retryDescription')}
                    retryLabel={t('common.actions.retry')}
                    nextFocusRef={frameRef}
                    className='border-b border-border'
                    onRetry={() => userStateQuery.refetch()}
                />
            ) : null}
            <div className='grid flex-1 grid-cols-1 lg:grid-cols-[minmax(0,1fr)_20rem]'>
                <TabsContent value={activeView} className='flex min-w-0 flex-col border-border lg:border-e'>
                    {isItinerary && days.length > 0 ? (
                        <>
                            <DayPicker
                                days={days.map((day) => ({
                                    id: day.id,
                                    date: day.date,
                                    shortLabel: day.shortLabel,
                                    completedCount: countCompleted(day),
                                    totalCount: day.scheduleItems.length,
                                }))}
                                activeDayIndex={activeDayIndex}
                                panelId={DAY_PANEL_ID}
                                onSelect={handleSelectDay}
                            />
                            <TripLegend kinds={shownTrip.scheduleKinds} />
                        </>
                    ) : null}
                    <AnimatePresence mode='wait' initial={false}>
                        <motion.div
                            key={isItinerary ? `itinerary-${activeDay?.id ?? 'empty'}` : activeView}
                            className='flex min-w-0 flex-col'
                            {...FADE}>
                            {isItinerary ? renderItinerary() : null}
                            {activeView === 'bookings' ? (
                                <BookingsPanel
                                    bookings={shownTrip.bookings}
                                    bookingNote={shownTrip.bookingNote}
                                    checkedIds={userState?.bookingCheckedIds ?? NO_IDS}
                                    isCheckable={isMember}
                                    storageBaseUrl={storageBaseUrl}
                                    onToggle={(bookingId, checked) => toggleBookingCheck.mutate({ bookingId, checked })}
                                />
                            ) : null}
                            {activeView === 'info' ? <InfoPanel sections={shownTrip.infoSections} days={days} /> : null}
                        </motion.div>
                    </AnimatePresence>
                    {isItinerary && shownTrip.bufferPolicy ? (
                        <p className='border-b border-border bg-card px-3.5 py-3 text-xs leading-relaxed wrap-anywhere text-muted-foreground'>
                            {shownTrip.bufferPolicy}
                        </p>
                    ) : null}
                    <div className='-mt-px border-b border-border'>
                        <TripFooter footerNote={shownTrip.footerNote} />
                    </div>
                </TabsContent>
                <TripSidebar
                    destinations={shownTrip.destinations}
                    eyebrow={shownTrip.eyebrow}
                    periodNote={shownTrip.periodNote}
                    sidebarNote={shownTrip.sidebarNote}
                    completedCount={completedScheduleCount}
                    totalCount={scheduleCount}
                    flights={shownTrip.flights}
                    lodgings={shownTrip.lodgings}
                    sidebarLinks={shownTrip.sidebarLinks}
                    disclaimer={shownTrip.disclaimer}
                    verifiedOn={shownTrip.verifiedOn}>
                    {isItinerary && activeDay ? <DayReference day={activeDay} /> : null}
                </TripSidebar>
            </div>
            {shouldRenderAiAssistant(mode, isAiEnabled, tripId) ? (
                <div className='-mt-px border-t border-border'>
                    <AiAssistant tripId={tripId} canEdit={canEdit(viewerRole)} configuredProviders={configuredProviders} />
                </div>
            ) : null}
        </>
    )

    useEffect(() => {
        activeTriggerRef.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    }, [activeView, hasTrip])

    return (
        <Tabs
            ref={frameRef}
            tabIndex={-1}
            value={activeView}
            className='min-w-0 flex-1 outline-none md:min-h-0 print:hidden'
            onValueChange={handleSelectView}>
            <PageFrame
                title={trip?.title ?? t('metadata.tripDetail.fallbackTitle')}
                description={
                    trip
                        ? [
                              formatTripDateRange(trip, locale),
                              formatTripLength({ ...trip, nights: trip.customNights, days: trip.customDays }, locale),
                              t('tripViewer.sidebarCompleted', { ratio: `${completedScheduleCount} / ${scheduleCount}` }),
                          ].join(' · ')
                        : undefined
                }
                end={
                    trip ? (
                        <>
                            {canEdit(viewerRole) ? (
                                <BarButton
                                    isCollapsible
                                    icon={<Pencil />}
                                    label={t('trips.card.edit')}
                                    href={`${TRIPS_PATH}/${encodeURIComponent(tripId)}/edit`}
                                    linkComponent={Link}
                                />
                            ) : null}
                            <BarButton
                                isCollapsible
                                icon={<Printer />}
                                label={t('tripViewer.printAll')}
                                href={printHref}
                                target='_blank'
                                rel='noopener noreferrer'
                                linkComponent={Link}
                            />
                            {canManage(viewerRole) ? (
                                <TripVisibilityToggle
                                    isPublic={trip.isPublic}
                                    isPending={updateShareSettings.isPending}
                                    onChange={(isPublic) => updateShareSettings.mutate({ isPublic, slug: trip.shareSlug ?? undefined })}
                                />
                            ) : null}
                        </>
                    ) : null
                }
                toolbar={hasTrip ? renderToolbar() : null}>
                {trip ? renderTrip(trip) : null}
                {!trip && isMember && detailQuery.isPending ? <TripViewerSkeleton label={t('ui.loading')} /> : null}
                {!trip && !(isMember && detailQuery.isPending) ? (
                    <LoadError
                        variant='page'
                        title={t('tripViewer.loadFailed')}
                        description={t('tripViewer.requestFailed')}
                        retryLabel={t('common.actions.retry')}
                        nextFocusRef={frameRef}
                        onRetry={() => detailQuery.refetch()}
                    />
                ) : null}
            </PageFrame>
        </Tabs>
    )
}
