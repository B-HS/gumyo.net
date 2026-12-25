import type { FC, ReactNode } from 'react'
import { Alert, AlertDescription, type AlertProps } from '@sharpening/core/components/alert'
import { cn } from '@sharpening/core/lib/cn'

export type ActionAlertProps = {
    variant: AlertProps['variant']
    icon?: ReactNode
    title?: string
    titleId?: string
    headingTag?: 'h1' | 'h2' | 'p'
    description: ReactNode
    actions?: ReactNode
    id?: string
    className?: string
}

const ICON_COLOR_CLASS = {
    default: 'text-muted-foreground',
    destructive: 'text-destructive',
    warning: 'text-warning',
    success: 'text-success',
    info: 'text-muted-foreground',
} as const satisfies Record<NonNullable<AlertProps['variant']>, string>

/**
 * Alert with buttons beside the text, or below it where the alert is under 384px wide. The icon sits in front of the title, or of the description without a title.
 */
export const ActionAlert: FC<ActionAlertProps> = ({
    variant,
    icon,
    title,
    titleId,
    headingTag: TitleTag = 'p',
    description,
    actions,
    id,
    className,
}) => {
    const iconCell = icon ? (
        <span aria-hidden='true' className={cn('mt-px shrink-0 [&_svg]:block [&_svg]:size-3.5', ICON_COLOR_CLASS[variant ?? 'default'])}>
            {icon}
        </span>
    ) : null

    return (
        <div className='@container w-full'>
            <Alert
                id={id}
                data-slot='action-alert'
                variant={variant}
                className={cn('gap-3 @sm:flex-row @sm:items-center @sm:justify-between', className)}>
                <div className='flex min-w-0 flex-col gap-1'>
                    {title ? (
                        <TitleTag id={titleId} className='flex items-start gap-1.5 text-xs leading-4 font-semibold text-foreground'>
                            {iconCell}
                            <span className='min-w-0'>{title}</span>
                        </TitleTag>
                    ) : null}
                    {description ? (
                        <div className='flex items-start gap-1.5'>
                            {title ? null : iconCell}
                            <AlertDescription className='min-w-0'>{description}</AlertDescription>
                        </div>
                    ) : null}
                </div>
                {actions ? <div className='flex shrink-0 flex-col gap-2 @sm:flex-row'>{actions}</div> : null}
            </Alert>
        </div>
    )
}
