import type { FC, PropsWithChildren } from 'react'
import { cn } from '@sharpening/core/lib/cn'

export type TripPrintSectionProps = PropsWithChildren<{ title: string; eyebrow?: string; className?: string }>

export const TripPrintSection: FC<TripPrintSectionProps> = ({ title, eyebrow, className, children }) => (
    <section className={cn('trip-print-section flex flex-col gap-2.5', className)}>
        <header className='flex items-baseline gap-2 border-b border-foreground/20 pb-1.5'>
            {eyebrow && <span className='font-mono text-3xs tracking-[0.18em] text-foreground/50 uppercase'>{eyebrow}</span>}
            <h2 className='min-w-0 text-[13px] font-semibold tracking-tight'>{title}</h2>
        </header>
        {children}
    </section>
)
