'use client'

import dayjs from 'dayjs'
import { EyeIcon, TriangleAlertIcon } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { useSearchParams } from 'next/navigation'
import { useRouter } from '@/i18n/navigation'
import { useState, type FC } from 'react'
import { useTripDetail } from '@/entities/trip/trip.query'
import { TripEditorSkeleton } from '@/features/trip-editor/trip-editor-skeleton'
import { FADE } from '@/shared/lib/motion'
import { CellButton } from '@/shared/ui/cell-button'
import { PageBar } from '@/shared/ui/page-bar'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@sharpening/core/components/tabs'
import { BasicsTab } from '@/widgets/trip-editor/basics-tab'
import { BookingsTab } from '@/widgets/trip-editor/bookings-tab'
import { DaysTab } from '@/widgets/trip-editor/days-tab'
import { InfoTab } from '@/widgets/trip-editor/info-tab'
import { KindsTab } from '@/widgets/trip-editor/kinds-tab'
import { ShareTab } from '@/widgets/trip-editor/share-tab'
import { SidebarTab } from '@/widgets/trip-editor/sidebar-tab'
import { TravelTab } from '@/widgets/trip-editor/travel-tab'
import { EDITOR_TAB_PARAM, EDITOR_TABS, resolveEditorTab, type EditorTab } from '@/widgets/trip-editor/trip-editor.constant'
import type { TripEditorTabProps } from '@/widgets/trip-editor/trip-editor.type'

const SAVED_TIME_FORMAT = 'HH:mm:ss'

const TAB_COMPONENT = {
    basics: BasicsTab,
    sidebar: SidebarTab,
    travel: TravelTab,
    kinds: KindsTab,
    days: DaysTab,
    bookings: BookingsTab,
    info: InfoTab,
    share: ShareTab,
} as const satisfies Record<EditorTab, FC<TripEditorTabProps>>

type TripEditorWidgetProps = {
    tripId: string
    isUploadEnabled: boolean
}

export const TripEditorWidget: FC<TripEditorWidgetProps> = ({ tripId, isUploadEnabled }) => {
    const t = useTranslations('tripEditor')
    const [savedAt, setSavedAt] = useState<string | null>(null)
    const router = useRouter()
    const searchParams = useSearchParams()
    const { data: detail, isLoading, isError } = useTripDetail(tripId)

    const activeTab = resolveEditorTab(searchParams.get(EDITOR_TAB_PARAM))
    const ActiveTab = TAB_COMPONENT[activeTab]

    if (isLoading || detail === undefined) {
        if (isError)
            return (
                <div className='flex flex-col items-center justify-center gap-6 bg-card p-3 text-center'>
                    <TriangleAlertIcon className='size-6 text-destructive' aria-hidden />
                    <div className='flex flex-col gap-1'>
                        <p className='text-sm font-medium'>{t('loadFailed')}</p>
                        <p className='text-xs text-muted-foreground'>{t('requestFailed')}</p>
                    </div>
                </div>
            )
        return <TripEditorSkeleton />
    }

    const isOwner = detail.viewerRole === 'owner'
    const tabCount = {
        basics: undefined,
        sidebar: detail.sidebarLinks.length,
        travel: detail.flights.length + detail.lodgings.length,
        kinds: detail.scheduleKinds.length,
        days: detail.days.length,
        bookings: detail.bookings.length,
        info: detail.infoSections.length,
        share: undefined,
    } as const satisfies Record<EditorTab, number | undefined>

    return (
        <Tabs
            className='flex-1 gap-px bg-seam'
            value={activeTab}
            onValueChange={(value) => router.replace(`/trips/${tripId}/edit?${EDITOR_TAB_PARAM}=${value}`, { scroll: false })}>
            <PageBar title={detail.title} description={savedAt === null ? t('savePerTab') : t('recentSaved', { time: savedAt })}>
                <CellButton asChild>
                    <Link href={`/trips/${tripId}`}>
                        <EyeIcon aria-hidden />
                        {t('view')}
                    </Link>
                </CellButton>
            </PageBar>
            <TabsList className='h-sub-bar border-b-0 bg-background'>
                {EDITOR_TABS.map((tab) => (
                    <TabsTrigger key={tab} value={tab}>
                        {tab === 'share' && !isOwner ? t('tabs.export') : t(`tabs.${tab}`)}
                        {tabCount[tab] !== undefined && <span className='font-mono text-muted-foreground tabular-nums'>{tabCount[tab]}</span>}
                    </TabsTrigger>
                ))}
            </TabsList>
            <TabsContent value={activeTab}>
                <AnimatePresence mode='wait' initial={false}>
                    <motion.div key={activeTab} {...FADE}>
                        <ActiveTab
                            tripId={tripId}
                            detail={detail}
                            isUploadEnabled={isUploadEnabled}
                            onSaved={() => setSavedAt(dayjs().format(SAVED_TIME_FORMAT))}
                        />
                    </motion.div>
                </AnimatePresence>
            </TabsContent>
            <div aria-hidden className='min-h-0 flex-1 bg-background' />
        </Tabs>
    )
}
