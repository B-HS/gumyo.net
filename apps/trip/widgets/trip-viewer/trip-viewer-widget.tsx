'use client'

import dayjs from 'dayjs'
import { PencilIcon, PrinterIcon, TriangleAlertIcon } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useLocale, useTranslations } from 'next-intl'
import { type FC, useEffect, useRef, useState } from 'react'
import { useTripDetail, useUpdateShareSettings } from '@/entities/trip/trip.query'
import { AiTripAssistant } from '@/widgets/ai/ai-trip-assistant'
import type { PublicTrip, TripDayDetail } from '@/entities/trip/trip.type'
import {
    useResetDayChecks,
    useSaveDayMemo,
    useToggleBookingCheck,
    useToggleScheduleCheck,
    useTripUserState,
} from '@/entities/user-state/user-state.query'
import { BookingsPanel } from '@/features/trip-viewer/bookings-panel'
import { DayPanel } from '@/features/trip-viewer/day-panel'
import { DayPicker } from '@/features/trip-viewer/day-picker'
import { DayReference } from '@/features/trip-viewer/day-reference'
import { InfoPanel } from '@/features/trip-viewer/info-panel'
import { TripLegend } from '@/features/trip-viewer/legend'
import { TripFooter } from '@/features/trip-viewer/trip-footer'
import { TripSidebar } from '@/features/trip-viewer/trip-sidebar'
import { formatPeriodLabel, formatRatio } from '@/features/trip-viewer/trip-viewer-format'
import { TripViewerSkeleton } from '@/features/trip-viewer/trip-viewer-skeleton'
import { TripVisibilityToggle } from '@/features/trip-viewer/trip-visibility-toggle'
import { TRIP_VIEW_PANEL_ID, ViewTabs } from '@/features/trip-viewer/view-tabs'
import type { TripView } from '@/shared/constant/trip'
import { FADE } from '@/shared/lib/motion'
import { replaceSearchParam } from '@/shared/lib/search-param'
import { formatTripLength } from '@/shared/lib/trip-length'
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@sharpening/core/components/alert-dialog'
import { CellButton } from '@/shared/ui/cell-button'
import { PageBar } from '@/shared/ui/page-bar'
import { SubBar } from '@/shared/ui/sub-bar'
import { Empty } from '@sharpening/core/components/empty'
import { useMounted } from '@/widgets/trip-viewer/use-mounted'
import { shouldRenderAiTripAssistant } from '@/widgets/trip-viewer/ai-entrypoint'
import { Link } from '@/i18n/navigation'

const DEFAULT_VIEW: TripView = 'itinerary'
const FIRST_DAY_INDEX = 0
const FIRST_DAY_ORDINAL = 1
const MEMO_DEBOUNCE_MS = 500
const DAY_PANEL_ID = 'trip-day-panel'

type MemoStatus = 'saving' | 'saved'

export type TripViewerMode = 'member' | 'public'

type TripViewerWidgetProps = {
    tripId?: string
    mode: TripViewerMode
    isAiEnabled: boolean
    initialTrip?: PublicTrip
    printHref?: string
    initialView?: TripView
    initialDayOrdinal?: number
}

const resolveTodayDayIndex = (days: readonly TripDayDetail[]) => {
    const today = dayjs().format('YYYY-MM-DD')
    const index = days.findIndex((day) => day.date >= today)
    return index === -1 ? FIRST_DAY_INDEX : index
}

export const TripViewerWidget: FC<TripViewerWidgetProps> = ({
    tripId,
    mode,
    isAiEnabled,
    initialTrip,
    printHref,
    initialView,
    initialDayOrdinal,
}) => {
    const locale = useLocale()
    const t = useTranslations('tripViewer')
    const tCard = useTranslations('trips.card')
    const memoTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({})

    const [selectedView, setSelectedView] = useState<TripView | null>(null)
    const [selectedDayIndex, setSelectedDayIndex] = useState<number | null>(null)
    const [hiddenCompletedDayIds, setHiddenCompletedDayIds] = useState<string[]>([])
    const [resetTargetDayId, setResetTargetDayId] = useState<string | null>(null)
    const [memoDrafts, setMemoDrafts] = useState<Record<string, string>>({})
    const [memoStatuses, setMemoStatuses] = useState<Record<string, MemoStatus>>({})

    const isMounted = useMounted()
    const detailQuery = useTripDetail(tripId ?? '')
    const userStateQuery = useTripUserState(tripId ?? '')
    const toggleScheduleCheck = useToggleScheduleCheck(tripId ?? '')
    const toggleBookingCheck = useToggleBookingCheck(tripId ?? '')
    const resetDayChecks = useResetDayChecks(tripId ?? '')
    const saveDayMemo = useSaveDayMemo(tripId ?? '')
    const updateShareSettings = useUpdateShareSettings(tripId ?? '')

    const isMember = mode === 'member'
    const trip = isMember ? detailQuery.data : initialTrip
    const isOwner = isMember && detailQuery.data?.viewerRole === 'owner'
    const canEdit = isMember && detailQuery.data !== undefined && detailQuery.data.viewerRole !== 'viewer'
    const days = trip?.days ?? []
    const checkedScheduleIds = userStateQuery.data?.scheduleCheckedIds ?? []
    const checkedBookingIds = userStateQuery.data?.bookingCheckedIds ?? []
    const checkedScheduleSet = new Set(checkedScheduleIds)
    const scheduleItems = days.flatMap((day) => day.scheduleItems)
    const completedScheduleCount = scheduleItems.filter((item) => checkedScheduleSet.has(item.id)).length
    const dayOrdinal = initialDayOrdinal ?? Number.NaN
    const hasDayParam = Number.isInteger(dayOrdinal) && dayOrdinal >= FIRST_DAY_ORDINAL && dayOrdinal <= days.length
    const fallbackDayIndex = isMounted ? resolveTodayDayIndex(days) : FIRST_DAY_INDEX
    const activeView = selectedView ?? initialView ?? DEFAULT_VIEW
    const activeDayIndex = selectedDayIndex ?? (hasDayParam ? dayOrdinal - FIRST_DAY_ORDINAL : fallbackDayIndex)
    const activeDay = days.at(activeDayIndex) ?? null
    const resetTargetDay = days.find((day) => day.id === resetTargetDayId) ?? null
    const resolveMemoLabel = (status: MemoStatus | undefined) => {
        if (status === 'saving') return t('memoSaving')
        if (status === 'saved') return t('memoSaved')
        return t('memoIdle')
    }

    const replaceParam = (key: string, value: string) => {
        if (isMember) replaceSearchParam(key, value)
    }

    const handleSelectView = (view: TripView) => {
        setSelectedView(view)
        replaceParam('view', view)
    }

    const handleSelectDay = (dayIndex: number) => {
        setSelectedDayIndex(dayIndex)
        replaceParam('day', String(dayIndex + FIRST_DAY_ORDINAL))
    }

    const handleToggleHideCompleted = (dayId: string) =>
        setHiddenCompletedDayIds((previous) => (previous.includes(dayId) ? previous.filter((id) => id !== dayId) : [...previous, dayId]))

    const handleMemoChange = (dayId: string, content: string) => {
        setMemoDrafts((previous) => ({ ...previous, [dayId]: content }))
        setMemoStatuses((previous) => ({ ...previous, [dayId]: 'saving' }))
        clearTimeout(memoTimersRef.current[dayId])
        memoTimersRef.current[dayId] = setTimeout(
            () => saveDayMemo.mutate({ dayId, content }, { onSuccess: () => setMemoStatuses((previous) => ({ ...previous, [dayId]: 'saved' })) }),
            MEMO_DEBOUNCE_MS,
        )
    }

    const handleConfirmReset = () => {
        if (resetTargetDay) resetDayChecks.mutate({ dayId: resetTargetDay.id, scheduleItemIds: resetTargetDay.scheduleItems.map((item) => item.id) })
        setResetTargetDayId(null)
    }

    const handleVisibilityChange = async (isPublic: boolean) => {
        if (!isOwner || !tripId || updateShareSettings.isPending || !trip) return
        try {
            await updateShareSettings.mutateAsync({ isPublic, slug: trip.shareSlug ?? undefined })
        } catch {
            // The mutation owns the translated error toast. Keep the switch on
            // the last confirmed query value until the server succeeds.
        }
    }

    useEffect(() => {
        const timers = memoTimersRef.current
        return () => Object.values(timers).forEach((timer) => clearTimeout(timer))
    }, [])

    if (isMember && detailQuery.isPending) return <TripViewerSkeleton />
    if (!trip)
        return (
            <Empty
                className='flex-1'
                icon={<TriangleAlertIcon className='text-destructive' aria-hidden />}
                title={t('loadFailed')}
                description={t('requestFailed')}
            />
        )

    const lengthLabel = formatTripLength(
        { startDate: trip.startDate, endDate: trip.endDate, nights: trip.customNights, days: trip.customDays },
        locale,
    )
    const isItinerary = activeView === 'itinerary'
    const isHideCompleted = activeDay !== null && hiddenCompletedDayIds.includes(activeDay.id)

    return (
        <div className='flex w-full flex-1 flex-col gap-px bg-seam print:hidden'>
            <PageBar
                title={trip.title}
                description={[
                    formatPeriodLabel(trip.startDate, trip.endDate, locale),
                    lengthLabel,
                    t('sidebarCompleted', { ratio: formatRatio(completedScheduleCount, scheduleItems.length) }),
                ].join(' · ')}>
                {canEdit && (
                    <CellButton asChild>
                        <Link href={`/trips/${encodeURIComponent(trip.id)}/edit`}>
                            <PencilIcon aria-hidden />
                            <span className='max-sm:sr-only'>{tCard('edit')}</span>
                        </Link>
                    </CellButton>
                )}
                <CellButton asChild>
                    <Link href={printHref ?? (tripId ? `/trips/${encodeURIComponent(tripId)}/print` : '/')} target='_blank' rel='noopener noreferrer'>
                        <PrinterIcon aria-hidden />
                        <span className='max-sm:sr-only'>{t('printAll')}</span>
                    </Link>
                </CellButton>
                {isOwner && (
                    <TripVisibilityToggle isPublic={trip.isPublic} isPending={updateShareSettings.isPending} onChange={handleVisibilityChange} />
                )}
            </PageBar>
            <div className='flex items-stretch gap-px bg-seam'>
                <SubBar className='min-w-0 flex-1'>
                    <ViewTabs activeView={activeView} onSelect={handleSelectView} />
                </SubBar>
                {isMember && isItinerary && activeDay && (
                    <>
                        <CellButton type='button' aria-pressed={isHideCompleted} onClick={() => handleToggleHideCompleted(activeDay.id)}>
                            {isHideCompleted ? t('showCompleted') : t('hideCompleted')}
                        </CellButton>
                        <CellButton type='button' onClick={() => setResetTargetDayId(activeDay.id)}>
                            {t('resetChecks')}
                        </CellButton>
                    </>
                )}
            </div>
            {!isMember && <p className='bg-card px-3 py-2 text-xs text-muted-foreground'>{t('publicNotice')}</p>}
            <div className='grid flex-1 grid-cols-1 gap-px bg-seam lg:grid-cols-[minmax(0,1fr)_20rem]'>
                <div id={TRIP_VIEW_PANEL_ID} className='flex min-w-0 flex-col gap-px bg-seam'>
                    {isItinerary && days.length > 0 && (
                        <>
                            <DayPicker
                                days={days.map((day) => ({
                                    id: day.id,
                                    date: day.date,
                                    shortLabel: day.shortLabel,
                                    completedCount: day.scheduleItems.filter((item) => checkedScheduleSet.has(item.id)).length,
                                    totalCount: day.scheduleItems.length,
                                }))}
                                activeDayIndex={activeDayIndex}
                                panelId={DAY_PANEL_ID}
                                onSelect={handleSelectDay}
                            />
                            <TripLegend kinds={trip.scheduleKinds} />
                        </>
                    )}
                    <AnimatePresence mode='wait' initial={false}>
                        <motion.div
                            key={isItinerary ? `itinerary-${activeDay?.id ?? 'empty'}` : activeView}
                            className='flex min-w-0 flex-col gap-px bg-seam'
                            {...FADE}>
                            {isItinerary && activeDay && (
                                <DayPanel
                                    key={activeDay.id}
                                    day={activeDay}
                                    scheduleKinds={trip.scheduleKinds}
                                    dayIndex={activeDayIndex}
                                    panelId={DAY_PANEL_ID}
                                    checkedItemIds={checkedScheduleIds}
                                    isHideCompleted={isHideCompleted}
                                    isCheckable={isMember}
                                    memo={memoDrafts[activeDay.id] ?? userStateQuery.data?.memos[activeDay.id] ?? ''}
                                    memoStateLabel={resolveMemoLabel(memoStatuses[activeDay.id])}
                                    onToggleItem={(itemId, checked) => toggleScheduleCheck.mutate({ itemId, checked })}
                                    onMemoChange={(content) => handleMemoChange(activeDay.id, content)}
                                />
                            )}
                            {isItinerary && !activeDay && <p className='bg-card p-6 text-center text-sm text-muted-foreground'>{t('noDays')}</p>}
                            {activeView === 'bookings' && (
                                <BookingsPanel
                                    bookings={trip.bookings}
                                    bookingNote={trip.bookingNote}
                                    checkedIds={checkedBookingIds}
                                    isCheckable={isMember}
                                    onToggle={(bookingId, checked) => toggleBookingCheck.mutate({ bookingId, checked })}
                                />
                            )}
                            {activeView === 'info' && <InfoPanel sections={trip.infoSections} days={days} />}
                        </motion.div>
                    </AnimatePresence>
                    {isItinerary && trip.bufferPolicy && <p className='bg-card p-3 text-xs break-keep text-muted-foreground'>{trip.bufferPolicy}</p>}
                    <TripFooter footerNote={trip.footerNote} />
                    <div aria-hidden className='min-h-0 flex-1 bg-background' />
                </div>
                <TripSidebar
                    destinations={trip.destinations}
                    eyebrow={trip.eyebrow}
                    periodNote={trip.periodNote}
                    sidebarNote={trip.sidebarNote}
                    completedCount={completedScheduleCount}
                    totalCount={scheduleItems.length}
                    flights={trip.flights}
                    lodgings={trip.lodgings}
                    sidebarLinks={trip.sidebarLinks}
                    disclaimer={trip.disclaimer}
                    verifiedOn={trip.verifiedOn}>
                    {isItinerary && activeDay && <DayReference day={activeDay} />}
                </TripSidebar>
            </div>
            {shouldRenderAiTripAssistant(mode, isAiEnabled, tripId) && <AiTripAssistant tripId={tripId} />}
            <AlertDialog open={resetTargetDay !== null} onOpenChange={(open) => !open && setResetTargetDayId(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>{t('resetTitle')}</AlertDialogTitle>
                        <AlertDialogDescription>
                            {t('resetDescription', { title: resetTargetDay?.title ?? t('defaultDayTitle') })}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>{t('cancel')}</AlertDialogCancel>
                        <AlertDialogAction onClick={handleConfirmReset}>{t('reset')}</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}
