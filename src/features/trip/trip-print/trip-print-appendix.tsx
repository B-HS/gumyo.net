import type { FC, PropsWithChildren } from 'react'
import { cn } from '@sharpening/core/lib/cn'

export type TripPrintAppendixProps = PropsWithChildren<{
    page: 'details' | 'bookings' | 'info' | 'footer'
    eyebrow: string
    title: string
    className?: string
}>

export const TripPrintAppendix: FC<TripPrintAppendixProps> = ({ page, eyebrow, title, className, children }) => (
    <article className='trip-print-page' data-print-page={page}>
        <div className={cn('trip-print-page-inner flex flex-col gap-5', className)}>
            <header>
                <p className='font-mono text-3xs tracking-[0.25em] text-foreground/50 uppercase'>{eyebrow}</p>
                <h1 className='mt-1 text-2xl font-semibold tracking-tight'>{title}</h1>
            </header>
            {children}
        </div>
    </article>
)
