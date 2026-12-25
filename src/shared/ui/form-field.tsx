import type { FC, PropsWithChildren, ReactNode } from 'react'
import { Field, FieldDescription, FieldError, FieldLabel } from '@sharpening/core/components/field'
import { cn } from '@sharpening/core/lib/cn'

export type FormFieldProps = PropsWithChildren<{
    label: ReactNode
    htmlFor: string
    labelAside?: ReactNode
    hint?: ReactNode
    error?: string
    className?: string
}>

export const FormField: FC<FormFieldProps> = ({ label, htmlFor, labelAside, hint, error, className, children }) => (
    <Field data-slot='form-field' className={cn('min-w-0', className)}>
        <div className='flex items-center justify-between gap-3'>
            <FieldLabel htmlFor={htmlFor} data-invalid={Boolean(error)} className='-my-0.5 min-w-0 leading-4'>
                {label}
            </FieldLabel>
            {labelAside ? <span className='shrink-0 text-2xs leading-none text-muted-foreground'>{labelAside}</span> : null}
        </div>
        {children}
        {hint ? <FieldDescription id={`${htmlFor}-hint`}>{hint}</FieldDescription> : null}
        <FieldError id={`${htmlFor}-error`} className='leading-4'>
            {error}
        </FieldError>
    </Field>
)
