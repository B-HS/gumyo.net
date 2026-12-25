'use client'

import { Eye } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { type FC, type KeyboardEvent, useEffect, useRef } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@sharpening/core/components/tabs'
import { useTripDetail } from '@entities/trip/trip/trip.query'
import type { TripDetail } from '@entities/trip/trip/trip.type'
import { PageFrame } from '@features/app-shell/page-frame'
import { FormScope } from '@features/trip/form/form-scope'
import { useSaveScope } from '@features/trip/form/use-save-scope'
import { TripEditorSkeleton } from '@features/trip/trip-editor/trip-editor-skeleton'
import { Link, useRouter } from '@shared/i18n/navigation'
import { TRIPS_PATH } from '@shared/trip/constants/route'
import { FADE } from '@shared/trip/lib/motion'
import { BarButton } from '@shared/ui/bar-button'
import { LoadError } from '@shared/ui/load-error'
import { EDITOR_TAB_PARAM, type EditorTab, resolveEditorTab } from '@widgets/trip/trip-editor/trip-editor.constant'
import type { TripEditorTab } from '@widgets/trip/trip-editor/trip-editor.type'

export type TripEditorWidgetProps = {
    tripId: string
    isUploadEnabled: boolean
    tabs: readonly TripEditorTab[]
}

const CONFIRM_KEY = 'Enter'

const getTabCounts = (detail: TripDetail): Partial<Record<EditorTab, number>> => ({
    sidebar: detail.sidebarLinks.length,
    travel: detail.flights.length + detail.lodgings.length,
    kinds: detail.scheduleKinds.length,
    days: detail.days.length,
    bookings: detail.bookings.length,
    info: detail.infoSections.length,
})

/**
 * Frame of the trip editor. Every form of the open tab shares one save bar, and switching tabs asks first while there is unsaved input.
 * Enter on a tab is handled here, because its default action would press the button that the question moves the focus to.
 */
export const TripEditorWidget: FC<TripEditorWidgetProps> = ({ tripId, isUploadEnabled, tabs }) => {
    const frameRef = useRef<HTMLDivElement>(null)
    const activeTriggerRef = useRef<HTMLButtonElement>(null)

    const t = useTranslations()
    const router = useRouter()
    const searchParams = useSearchParams()
    const scope = useSaveScope()
    const { data: detail, isError, refetch } = useTripDetail(tripId)

    const tripPath = `${TRIPS_PATH}/${tripId}`
    const activeTab = resolveEditorTab(searchParams.get(EDITOR_TAB_PARAM))
    const ActiveTab = tabs.find(({ id }) => id === activeTab)?.render
    const hasDetail = detail !== undefined
    const tabCounts = hasDetail ? getTabCounts(detail) : {}

    const getTabLabel = ({ id, labelKey }: TripEditorTab) =>
        t(`tripEditor.${id === 'share' && detail?.viewerRole !== 'owner' ? 'tabs.export' : labelKey}`)

    const handleTabChange = (tab: string) =>
        scope.requestLeave(() => router.replace(`${tripPath}/edit?${EDITOR_TAB_PARAM}=${tab}`, { scroll: false }))

    const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, tab: EditorTab) => {
        if (event.key !== CONFIRM_KEY) return

        event.preventDefault()
        if (tab !== activeTab) handleTabChange(tab)
    }

    useEffect(() => {
        activeTriggerRef.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    }, [activeTab, hasDetail])

    return (
        <Tabs
            ref={frameRef}
            tabIndex={-1}
            value={activeTab}
            activationMode={scope.hasUnsavedInput ? 'manual' : 'automatic'}
            className='min-w-0 flex-1 outline-none md:min-h-0'
            onValueChange={handleTabChange}>
            <FormScope scope={scope}>
                <PageFrame
                    title={detail?.title ?? t('metadata.tripEdit.title')}
                    end={<BarButton label={t('tripEditor.view')} icon={<Eye />} isCollapsible href={tripPath} linkComponent={Link} />}
                    toolbar={
                        hasDetail ? (
                            <TabsList className='shrink-0'>
                                {tabs.map((tab) => (
                                    <TabsTrigger
                                        key={tab.id}
                                        ref={tab.id === activeTab ? activeTriggerRef : null}
                                        value={tab.id}
                                        onKeyDown={(event) => handleTabKeyDown(event, tab.id)}>
                                        {getTabLabel(tab)}
                                        {tabCounts[tab.id] === undefined ? null : (
                                            <span className='font-mono text-muted-foreground tabular-nums'>{tabCounts[tab.id]}</span>
                                        )}
                                    </TabsTrigger>
                                ))}
                            </TabsList>
                        ) : null
                    }>
                    {hasDetail ? (
                        <TabsContent value={activeTab}>
                            <AnimatePresence mode='wait' initial={false}>
                                <motion.div key={activeTab} {...FADE}>
                                    {ActiveTab ? <ActiveTab tripId={tripId} detail={detail} isUploadEnabled={isUploadEnabled} /> : null}
                                </motion.div>
                            </AnimatePresence>
                        </TabsContent>
                    ) : null}
                    {!hasDetail && isError ? (
                        <LoadError
                            variant='page'
                            title={t('tripEditor.loadFailed')}
                            description={t('tripEditor.requestFailed')}
                            retryLabel={t('common.actions.retry')}
                            nextFocusRef={frameRef}
                            onRetry={() => refetch()}
                        />
                    ) : null}
                    {!hasDetail && !isError ? <TripEditorSkeleton label={t('ui.loading')} /> : null}
                </PageFrame>
            </FormScope>
        </Tabs>
    )
}
