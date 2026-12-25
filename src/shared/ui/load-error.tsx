'use client'

import { TriangleAlert } from 'lucide-react'
import { type FC, type ReactNode, useId } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { ActionAlert } from '@shared/ui/action-alert'
import { RetryButton, type RetryButtonProps } from '@shared/ui/retry-button'

export type LoadErrorProps = Omit<RetryButtonProps, 'label'> & {
    title: string
    description?: string
    retryLabel: string
    variant?: 'page' | 'inline'
    headingTag?: 'h1' | 'h2' | 'p'
    secondaryAction?: ReactNode
    /** Keeps the button as wide as its text where it sits below the text. For a failure inside a conversation. */
    isActionFitted?: boolean
    className?: string
}

/**
 * Failed request with a retry button. Render it only when there is no earlier data to keep on screen.
 * Pass `nextFocusRef`, the section that shows the loaded data, to keep the keyboard focus after a retry that works.
 */
export const LoadError: FC<LoadErrorProps> = ({
    title,
    description,
    retryLabel,
    variant = 'inline',
    headingTag = variant === 'page' ? 'h2' : 'p',
    secondaryAction,
    isActionFitted = false,
    className,
    ...retryProps
}) => {
    const titleId = useId()

    const alertProps = {
        variant: 'destructive',
        icon: <TriangleAlert />,
        title,
        headingTag,
        description,
        actions: (
            <>
                <RetryButton label={retryLabel} {...retryProps} />
                {secondaryAction}
            </>
        ),
    } as const

    if (variant === 'inline')
        return (
            <div data-slot='load-error' className={cn('p-3.5', className)}>
                <ActionAlert {...alertProps} className={cn(isActionFitted && 'items-start')} />
            </div>
        )

    return (
        <section
            data-slot='load-error'
            aria-labelledby={titleId}
            className={cn('flex min-h-72 flex-1 items-center justify-center bg-background p-4 sm:p-6', className)}>
            <ActionAlert
                {...alertProps}
                titleId={titleId}
                className='mx-auto max-w-md gap-3.5 px-4 py-3.5 @sm:flex-col @sm:items-stretch @sm:justify-start'
            />
        </section>
    )
}
