import type { FC } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { Typography } from '@sharpening/core/components/typography'

type EamusementHandoffProgressProps = {
    title: string
    description: string
}

const COUNT_SKELETON_IDS = ['received', 'matched', 'changed'] as const
const ROW_SKELETON_IDS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'] as const

export const EamusementHandoffProgress: FC<EamusementHandoffProgressProps> = ({ title, description }) => (
    <div role='status' aria-live='polite' aria-busy='true' className='min-w-0'>
        <div className='grid min-w-0 gap-1 p-3.5'>
            <Typography asChild variant='h3'>
                <p>{title}</p>
            </Typography>
            <Typography variant='muted'>{description}</Typography>
        </div>
        <div aria-hidden='true' className='@container min-w-0'>
            <div className='grid grid-cols-3 gap-px border-y border-border bg-border bg-clip-padding'>
                {COUNT_SKELETON_IDS.map((id) => (
                    <div key={id} className='flex h-19 min-w-0 flex-col justify-between bg-card px-3.5 py-3'>
                        <Skeleton className='h-3 w-12' />
                        <Skeleton className='h-6 w-16 max-w-full' />
                    </div>
                ))}
            </div>
            <div className='h-8 border-b border-border bg-muted/45' />
            {ROW_SKELETON_IDS.map((id) => (
                <div key={id} className='flex h-14 items-center justify-between gap-3 border-b border-border px-3.5 @2xl:h-9'>
                    <Skeleton className='h-3 w-2/5' />
                    <Skeleton className='h-3 w-16' />
                </div>
            ))}
        </div>
    </div>
)
