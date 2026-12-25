import type { ComponentProps, FC, ReactNode } from 'react'
import { FieldDescription, FieldLabel } from '@sharpening/core/components/field'
import { Switch } from '@sharpening/core/components/switch'
import { cn } from '@sharpening/core/lib/cn'

export type SwitchFieldProps = Omit<ComponentProps<typeof Switch>, 'id' | 'aria-describedby'> & {
    id: string
    label: ReactNode
    description?: string
    fieldClassName?: string
}

export const SwitchField: FC<SwitchFieldProps> = ({ id, label, description, disabled, fieldClassName, ...props }) => {
    const descriptionId = `${id}-hint`

    return (
        <div data-slot='switch-field' className={cn('flex min-w-0 items-center justify-between gap-4', fieldClassName)}>
            <div className={cn('flex min-w-0 flex-col gap-1', disabled && 'opacity-40')}>
                <FieldLabel htmlFor={id} className='min-w-0 leading-4'>
                    {label}
                </FieldLabel>
                {description ? <FieldDescription id={descriptionId}>{description}</FieldDescription> : null}
            </div>
            <Switch {...props} id={id} disabled={disabled} aria-describedby={description ? descriptionId : undefined} />
        </div>
    )
}
