import type { FC, PropsWithChildren } from 'react'
import { Typography } from '@sharpening/core/components/typography'
import { cn } from '@sharpening/core/lib/cn'

export type LeadTextProps = PropsWithChildren<{ title?: string; description: string; className?: string }>

export const LeadText: FC<LeadTextProps> = ({ title, description, className, children }) => (
    <div data-slot='lead-text' className={cn('flex min-w-0 flex-col gap-1.5 bg-card px-3.5 py-4', className)}>
        {title ? <p className='text-sm font-semibold text-foreground'>{title}</p> : null}
        <Typography variant='body' className='text-muted-foreground'>
            {description}
        </Typography>
        {children}
    </div>
)
