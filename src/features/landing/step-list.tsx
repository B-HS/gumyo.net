import type { ComponentType, FC, PropsWithChildren } from 'react'
import { cn } from '@sharpening/core/lib/cn'

export type StepListProps = {
    steps: readonly { id: string; title: string; description: string }[]
    contentComponent?: 'div' | ComponentType<PropsWithChildren<{ className?: string }>>
    className?: string
}

const FIRST_STEP_NUMBER = 1
const STEP_NUMBER_DIGITS = 2

export const StepList: FC<StepListProps> = ({ steps, contentComponent: ContentComponent = 'div', className }) => (
    <ol data-slot='step-list' className={cn('flex min-w-0 grow flex-col bg-card', className)}>
        {steps.map(({ id, title, description }, index) => (
            <li key={id} className='flex min-h-14 items-center border-b border-border px-3.5 py-2 last:border-b-0'>
                <ContentComponent className='flex min-w-0 items-center gap-2.5'>
                    <span className='shrink-0 font-mono text-2xs text-muted-foreground tabular-nums'>
                        {String(index + FIRST_STEP_NUMBER).padStart(STEP_NUMBER_DIGITS, '0')}
                    </span>
                    <div className='min-w-0'>
                        <h3 className='text-xs font-medium text-foreground'>{title}</h3>
                        <p className='text-2xs text-muted-foreground'>{description}</p>
                    </div>
                </ContentComponent>
            </li>
        ))}
    </ol>
)
