import type { FC } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { cn } from '@sharpening/core/lib/cn'
import { DAYS_IN_WEEK, MIN_WEEK_HEIGHT_PX, WEEKS_IN_GRID } from '@features/calendar/month-grid/month-grid.constant'
import { CALENDAR_MESSAGES } from '@shared/calendar/messages/ko'
import { getSiteConfig } from '@shared/constants/site'
import { SITE_TRACK } from '@shared/constants/site-track'
import { BrandLink } from '@shared/ui/brand-link'
import { LoadingRegion } from '@shared/ui/loading-region'
import { SiteHeader } from '@shared/ui/site-header'

const GROUP_ROW_COUNT = 6
const HEADER_CELLS = [
    { id: 'today', className: SITE_TRACK.TEXT },
    { id: 'previous', className: 'w-10' },
    { id: 'next', className: 'w-10' },
    { id: 'theme', className: 'w-10' },
    { id: 'account', className: SITE_TRACK.TEXT },
]

const createIndexes = (length: number) => Array.from({ length }, (_, index) => index)

export const CalendarLoading: FC = () => (
    <div className='flex h-dvh flex-col overflow-hidden'>
        <SiteHeader
            brand={
                <>
                    <div className='w-10 shrink-0 border-e border-border md:hidden' />
                    <BrandLink name={getSiteConfig('calendar').name} className='hidden md:flex' />
                </>
            }
            end={HEADER_CELLS.map(({ id, className }) => (
                <div key={id} className={cn('border-s border-border', className)} />
            ))}>
            <div className='flex min-w-0 flex-1 items-center px-3.5'>
                <Skeleton className='h-3 w-12' />
            </div>
        </SiteHeader>
        <LoadingRegion label={CALENDAR_MESSAGES.common.loading} className='flex min-h-0 flex-1'>
            <div className='hidden w-rail shrink-0 flex-col overflow-hidden border-e border-sidebar-border bg-sidebar md:flex'>
                <div className='flex h-sub-bar shrink-0 items-stretch border-b border-sidebar-border'>
                    <div className='flex min-w-0 flex-1 items-center px-3.5'>
                        <Skeleton className='h-3 w-12' />
                    </div>
                    <div className='w-10 shrink-0 border-s border-sidebar-border' />
                    <div className='w-10 shrink-0 border-s border-sidebar-border' />
                </div>
                <div className='shrink-0 border-b border-sidebar-border p-3'>
                    <Skeleton className='h-48' />
                </div>
                {createIndexes(GROUP_ROW_COUNT).map((row) => (
                    <div key={row} className='flex h-9 shrink-0 items-center gap-2.5 px-3.5'>
                        <Skeleton className='size-3.5' />
                        <Skeleton className='h-3 w-24' />
                    </div>
                ))}
            </div>
            <div className='flex min-w-0 flex-1 flex-col bg-card'>
                <div className='grid h-8 shrink-0 grid-cols-7 border-b border-border md:h-sub-bar'>
                    {createIndexes(DAYS_IN_WEEK).map((day) => (
                        <div key={day} className='flex items-center justify-center border-e border-border last:border-e-0'>
                            <Skeleton className='h-2.5 w-4' />
                        </div>
                    ))}
                </div>
                <div className='flex min-h-0 flex-1 flex-col divide-y divide-border overflow-hidden'>
                    {createIndexes(WEEKS_IN_GRID).map((week) => (
                        <div key={week} className='grid flex-1 grid-cols-7 divide-x divide-border' style={{ minHeight: MIN_WEEK_HEIGHT_PX }}>
                            {createIndexes(DAYS_IN_WEEK).map((day) => (
                                <div key={day}>
                                    <div className='flex h-7 items-center justify-end px-1.5'>
                                        <Skeleton className='h-3 w-4' />
                                    </div>
                                </div>
                            ))}
                        </div>
                    ))}
                </div>
            </div>
        </LoadingRegion>
    </div>
)
