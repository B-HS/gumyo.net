import type { FC, PropsWithChildren, ReactNode } from 'react'
import { FieldDescription, FieldError, FieldLabel } from '@sharpening/core/components/field'
import { cn } from '@sharpening/core/lib/cn'

export type SettingsRowProps = PropsWithChildren<{
    label: ReactNode
    htmlFor?: string
    labelId?: string
    description?: ReactNode
    descriptionId?: string
    error?: string
    errorId?: string
    isWide?: boolean
    action?: ReactNode
    className?: string
    controlClassName?: string
}>

const LABEL_CLASS_NAME = 'min-w-0 leading-normal'
const ACTION_CLASS_NAME = [
    'flex h-9 shrink-0 items-stretch border-t border-border *:flex-1 *:border-s *:border-border *:first:border-s-0',
    '@3xl/settings:ms-auto @3xl/settings:h-auto @3xl/settings:border-s @3xl/settings:border-t-0',
    '@3xl/settings:*:min-w-20 @3xl/settings:*:flex-none @3xl/settings:*:first:min-w-[calc(--spacing(20)_-_1px)]',
]

export const SettingsRow: FC<SettingsRowProps> = ({
    label,
    htmlFor,
    labelId,
    description,
    descriptionId,
    error,
    errorId,
    isWide = false,
    action,
    className,
    controlClassName,
    children,
}) => {
    const isInvalid = Boolean(error)
    const hasDescriptionCell = !isWide && Boolean(description)
    const descriptionText = description ? (
        <FieldDescription id={descriptionId} className='min-w-0 leading-4'>
            {description}
        </FieldDescription>
    ) : null

    return (
        <div data-slot='settings-row' className={cn('flex flex-col border-b border-border bg-card @3xl/settings:flex-row', className)}>
            <div className='flex min-w-0 items-center px-3.5 pt-2.5 @3xl/settings:w-rail @3xl/settings:shrink-0 @3xl/settings:border-e @3xl/settings:border-border @3xl/settings:py-1.5'>
                {htmlFor ? (
                    <FieldLabel id={labelId} htmlFor={htmlFor} data-invalid={isInvalid} className={LABEL_CLASS_NAME}>
                        {label}
                    </FieldLabel>
                ) : (
                    <FieldLabel asChild data-invalid={isInvalid} className={LABEL_CLASS_NAME}>
                        <span id={labelId}>{label}</span>
                    </FieldLabel>
                )}
            </div>
            <div
                className={cn(
                    'flex min-w-0 flex-col justify-center gap-1 px-3.5 pt-1.5 @3xl/settings:px-2 @3xl/settings:pb-1.5',
                    hasDescriptionCell ? 'pb-1.5' : 'pb-2.5',
                    isWide ? '@3xl/settings:flex-1' : '@3xl/settings:w-bar-cell @3xl/settings:min-w-min @3xl/settings:shrink-0',
                    controlClassName,
                )}>
                {children}
                <FieldError id={errorId} className='leading-4'>
                    {error}
                </FieldError>
                {isWide ? descriptionText : null}
            </div>
            {hasDescriptionCell ? (
                <div className='flex min-w-0 flex-1 items-center px-3.5 pb-2.5 @3xl/settings:px-2 @3xl/settings:py-1.5'>{descriptionText}</div>
            ) : null}
            {action ? <div className={cn(ACTION_CLASS_NAME)}>{action}</div> : null}
        </div>
    )
}
