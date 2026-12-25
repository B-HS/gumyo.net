import type { FC, ReactNode } from 'react'
import { Typography } from '@sharpening/core/components/typography'
import { cn } from '@sharpening/core/lib/cn'

export type FactListItem = {
    id: string
    label: ReactNode
    value: ReactNode
    isMono?: boolean
    isCode?: boolean
    isControl?: boolean
    className?: string
}
export type FactListProps = { items: readonly FactListItem[]; variant?: 'card' | 'rail'; className?: string }

export const FactList: FC<FactListProps> = ({ items, variant = 'card', className }) => (
    <div data-slot='fact-list' className='min-w-0 overflow-clip'>
        <dl className={cn('-me-px -mb-px grid', variant === 'rail' ? 'bg-sidebar' : 'bg-card', className)}>
            {items.map(({ id, label, value, isMono = false, isCode = false, isControl = false, className: itemClassName }) => (
                <div
                    key={id}
                    className={cn(
                        'grid min-h-8 min-w-0 grid-cols-[auto_minmax(4rem,1fr)] content-center gap-x-3 border-e border-b border-border px-3.5',
                        isControl ? 'items-center' : 'items-baseline py-1.5',
                        itemClassName,
                    )}>
                    <dt className='text-xs leading-4 text-muted-foreground'>
                        {isCode ? (
                            <Typography asChild variant='eyebrow' className='font-mono'>
                                <span>{label}</span>
                            </Typography>
                        ) : (
                            label
                        )}
                    </dt>
                    <dd
                        className={cn(
                            'min-w-0 text-end wrap-anywhere text-foreground tabular-nums **:data-[slot=timestamp]:text-inherit',
                            isMono ? 'font-mono text-2xs' : 'text-xs',
                            'leading-4',
                        )}>
                        {value}
                    </dd>
                </div>
            ))}
        </dl>
    </div>
)
