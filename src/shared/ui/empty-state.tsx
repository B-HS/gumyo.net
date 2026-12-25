import type { FC, ReactNode } from 'react'
import { Empty } from '@sharpening/core/components/empty'
import { cn } from '@sharpening/core/lib/cn'

export type EmptyStateProps = {
    title: string
    description?: string
    size?: 'page' | 'section' | 'inline'
    icon?: ReactNode
    action?: ReactNode
    hasReticle?: boolean
    className?: string
}

const SIZE_CLASS = {
    page: 'min-h-72 flex-1',
    section: 'min-h-36',
    inline: 'min-h-0 p-3.5',
} as const

/**
 * Empty result. Only `page` and a drop area marked with `hasReticle` show the icon.
 */
export const EmptyState: FC<EmptyStateProps> = ({ title, description, size = 'page', icon, action, hasReticle = false, className }) => {
    const hasIcon = Boolean(icon) && (size === 'page' || hasReticle)

    return (
        <Empty
            data-slot='empty-state'
            title={title}
            description={description}
            icon={
                hasIcon ? (
                    <span aria-hidden='true' className='[&_svg]:block [&_svg]:size-6'>
                        {icon}
                    </span>
                ) : undefined
            }
            action={action}
            hasReticle={hasReticle}
            className={cn(SIZE_CLASS[size], className)}
        />
    )
}
