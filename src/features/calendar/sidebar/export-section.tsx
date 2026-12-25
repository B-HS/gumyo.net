'use client'

import { TriangleAlert } from 'lucide-react'
import { type FC, useId, useRef, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { formatLabel } from '@sharpening/core/lib/labels'
import type { CalendarSubscription } from '@entities/hub-calendar/hub-calendar.type'
import { CaldavProfileDialog } from '@features/caldav-profile-dialog/caldav-profile-dialog'
import { CALENDAR_MESSAGES } from '@shared/calendar/messages/ko'
import { formatKstDateTime } from '@shared/lib/date'
import { ActionAlert } from '@shared/ui/action-alert'
import { LoadError } from '@shared/ui/load-error'
import { LoadingRegion } from '@shared/ui/loading-region'
import { SectionBar } from '@shared/ui/section-bar'

export type ExportSectionState =
    { status: 'loading' } | { status: 'error'; onRetry: () => Promise<unknown> } | { status: 'ready'; subscription: CalendarSubscription }

export type ExportSectionProps = { state: ExportSectionState }

const ICS_FILE_NAME = 'calendar.ics'
const BODY_CLASS = 'flex flex-col gap-2 p-3.5'

const { common, export: messages } = CALENDAR_MESSAGES

export const ExportSection: FC<ExportSectionProps> = ({ state }) => {
    const sectionRef = useRef<HTMLElement>(null)
    const [isProfileOpen, setIsProfileOpen] = useState(false)
    const titleId = useId()

    const renderBody = () => {
        if (state.status === 'loading')
            return (
                <LoadingRegion label={common.loading} className={BODY_CLASS}>
                    <Skeleton className='h-7' />
                    <Skeleton className='h-7' />
                </LoadingRegion>
            )
        if (state.status === 'error')
            return <LoadError title={messages.loadError} retryLabel={common.retry} nextFocusRef={sectionRef} onRetry={state.onRetry} />

        const { isActive, icsUrl, caldavUrl, token, name, lastAccessedAt } = state.subscription
        return (
            <div className={BODY_CLASS}>
                {isActive ? null : <ActionAlert variant='warning' icon={<TriangleAlert />} description={messages.disabled} />}
                <Button variant='outline' size='sm' disabled={!isActive} onClick={() => setIsProfileOpen(true)}>
                    {messages.saveCaldavProfile}
                </Button>
                {isActive ? (
                    <Button asChild variant='outline' size='sm'>
                        <a href={icsUrl} download={ICS_FILE_NAME}>
                            {messages.downloadIcs}
                        </a>
                    </Button>
                ) : (
                    <Button variant='outline' size='sm' disabled>
                        {messages.downloadIcs}
                    </Button>
                )}
                {lastAccessedAt ? (
                    <p className='text-2xs leading-normal text-muted-foreground tabular-nums'>
                        {formatLabel(messages.lastConnected, { time: formatKstDateTime(lastAccessedAt) })}
                    </p>
                ) : null}
                <CaldavProfileDialog
                    open={isProfileOpen && isActive}
                    caldavUrl={caldavUrl}
                    token={token}
                    defaultName={name}
                    labels={messages.caldavProfile}
                    onOpenChange={setIsProfileOpen}
                />
            </div>
        )
    }

    return (
        <section ref={sectionRef} tabIndex={-1} aria-labelledby={titleId} className='shrink-0 border-t border-sidebar-border outline-none'>
            <SectionBar title={messages.title} titleId={titleId} variant='rail' />
            {renderBody()}
        </section>
    )
}
