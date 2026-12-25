'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Checkbox } from '@sharpening/core/components/checkbox'
import { Label } from '@sharpening/core/components/label'
import { cn } from '@sharpening/core/lib/cn'
import type { TripBookingDetail } from '@entities/trip/trip/trip.type'
import { BookingAttachments } from '@features/trip/trip-viewer/booking-attachments'
import { CompletionProgress } from '@features/trip/trip-viewer/completion-progress'
import { ViewerLink } from '@features/trip/trip-viewer/viewer-link'
import { StaggerItem } from '@shared/trip/ui/stagger-item'
import { StaggerList } from '@shared/trip/ui/stagger-list'
import { LineClipFrame } from '@shared/ui/line-clip-frame'
import { Section } from '@shared/ui/section'

const TITLE_CLASS = 'block min-w-0 flex-1 text-sm leading-snug font-medium wrap-anywhere'

export type BookingsPanelProps = {
    bookings: readonly TripBookingDetail[]
    bookingNote: string | null
    checkedIds: readonly string[]
    isCheckable: boolean
    /** Public address of the trip storage. Only its images get an optimized thumbnail. */
    storageBaseUrl: string | null
    onToggle?: (bookingId: string, checked: boolean) => void
}

export const BookingsPanel: FC<BookingsPanelProps> = ({ bookings, bookingNote, checkedIds, isCheckable, storageBaseUrl, onToggle }) => {
    const t = useTranslations('tripViewer')

    const checkedSet = new Set(checkedIds)
    const completedCount = bookings.filter(({ id }) => checkedSet.has(id)).length

    return (
        <Section title={t('bookingsTitle')} count={bookings.length}>
            {bookingNote && <p className='border-b border-border px-3.5 py-3 text-sm leading-relaxed'>{bookingNote}</p>}
            <div className='flex flex-col gap-2 border-b border-border px-3.5 py-3'>
                <CompletionProgress
                    label={t('completedRatioAria')}
                    text={t('completedRatioMark', { ratio: `${completedCount} / ${bookings.length}` })}
                    completedCount={completedCount}
                    totalCount={bookings.length}
                />
                {isCheckable && <p className='text-2xs leading-4 text-muted-foreground'>{t('storageHint')}</p>}
            </div>
            <LineClipFrame className='bg-background'>
                <StaggerList as='ul' className='-me-px -mb-px grid grid-cols-1 *:border-e *:border-b *:border-border sm:grid-cols-2 xl:grid-cols-3'>
                    {bookings.map(({ id, title, whenLabel, priority, linkUrl, linkLabel, actionNote, attachments, planStatus }) => {
                        const hasLink = Boolean(linkUrl && linkLabel)
                        const checkboxId = `booking-check-${id}`

                        return (
                            <StaggerItem
                                key={id}
                                as='li'
                                className={cn('flex min-w-0 flex-col gap-2 px-3.5 py-3', checkedSet.has(id) ? 'bg-muted' : 'bg-card')}>
                                {isCheckable ? (
                                    <div className='flex items-start gap-2.5'>
                                        <Checkbox
                                            id={checkboxId}
                                            className='mt-0.5'
                                            checked={checkedSet.has(id)}
                                            aria-label={t('bookingCheckAria', { title })}
                                            onCheckedChange={(checked) => onToggle?.(id, checked === true)}
                                        />
                                        <Label htmlFor={checkboxId} className={cn(TITLE_CLASS, 'cursor-pointer')}>
                                            {title}
                                        </Label>
                                    </div>
                                ) : (
                                    <h3 className={cn(TITLE_CLASS, 'flex-none')}>{title}</h3>
                                )}
                                <p className='text-xs text-muted-foreground'>
                                    {[whenLabel, t(`bookingPriority.${priority}`)].filter(Boolean).join(' · ')}
                                </p>
                                {(hasLink || actionNote) && (
                                    <p className='text-xs leading-relaxed wrap-anywhere'>
                                        {linkUrl && linkLabel && <ViewerLink href={linkUrl}>{linkLabel}</ViewerLink>}
                                        {hasLink && actionNote && ', '}
                                        {actionNote}
                                    </p>
                                )}
                                <BookingAttachments attachments={attachments} storageBaseUrl={storageBaseUrl} />
                                {planStatus && <p className='mt-auto text-xs text-muted-foreground'>{t('planStatusNote', { status: planStatus })}</p>}
                            </StaggerItem>
                        )
                    })}
                </StaggerList>
            </LineClipFrame>
        </Section>
    )
}
