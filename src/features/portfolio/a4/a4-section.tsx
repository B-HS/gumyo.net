import type { FC, PropsWithChildren } from 'react'
import { cn } from '@sharpening/core/lib/cn'

type A4SectionProps = PropsWithChildren<{ title: string; className?: string }>

export const A4Section: FC<A4SectionProps> = ({ title, className, children }) => (
    <section className={cn('flex min-w-0 flex-col gap-1.5', className)}>
        <h2 className='text-xs font-medium tracking-wider text-muted-foreground'>{title}</h2>
        {children}
    </section>
)
