import type { FC, PropsWithChildren, ReactNode } from 'react'
import { cn } from '@lib/utils'

type PanelSectionProps = PropsWithChildren<{ title: string; description?: string; action?: ReactNode; className?: string; contentClassName?: string }>

export const PanelSection: FC<PanelSectionProps> = ({ title, description, action, className, contentClassName, children }) => (
    <section className={cn('flex min-w-0 flex-col border-b border-border bg-card', className)}>
        <header className='flex min-h-nav-item shrink-0 items-stretch justify-between border-b border-border'>
            <div className='flex min-w-0 flex-wrap items-center gap-x-2 px-3 py-1.5'>
                <h3 className='text-xs font-semibold'>{title}</h3>
                {description && <p className='text-2xs text-muted-foreground'>{description}</p>}
            </div>
            {action}
        </header>
        <div className={cn('flex flex-col gap-3 p-3', contentClassName)}>{children}</div>
    </section>
)
