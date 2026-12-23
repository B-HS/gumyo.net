import type { FC, PropsWithChildren } from 'react'
import { cn } from '@lib/utils'

type SectionProps = PropsWithChildren<{ title: string; note?: string; id?: string; className?: string }>

export const Section: FC<SectionProps> = ({ title, note, id, className, children }) => (
    <section id={id} className={cn('flex min-w-0 flex-col border-b border-border bg-card', className)}>
        <h2 className='sp-panel-header text-xs font-semibold'>
            {title}
            {note && <span className='text-2xs font-normal text-muted-foreground'>{note}</span>}
        </h2>
        {children}
    </section>
)
