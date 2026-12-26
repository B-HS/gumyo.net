import { type FC, type PropsWithChildren, type ReactNode, useId } from 'react'
import { Typography } from '@sharpening/core/components/typography'
import { cn } from '@sharpening/core/lib/cn'

export type DashboardSubsectionProps = PropsWithChildren<{ title: string; end?: ReactNode; className?: string; contentClassName?: string }>

/** Named part of a `DashboardPanel`. The parent draws the line between two parts, for example with `gap-px bg-border`. */
export const DashboardSubsection: FC<DashboardSubsectionProps> = ({ title, end, className, contentClassName, children }) => {
    const titleId = useId()

    return (
        <section aria-labelledby={titleId} data-slot='dashboard-subsection' className={cn('flex min-w-0 flex-col bg-card', className)}>
            <div className='flex h-7 shrink-0 items-stretch justify-between border-b border-border'>
                <Typography asChild variant='micro' className='min-w-0 self-center truncate px-3.5'>
                    <h3 id={titleId}>{title}</h3>
                </Typography>
                {end ? <div className='flex shrink-0 items-stretch *:h-auto *:min-h-0'>{end}</div> : null}
            </div>
            <div className={cn('flex min-w-0 flex-1 flex-col', contentClassName)}>{children}</div>
        </section>
    )
}
