import { useId, type ComponentProps, type FC, type ReactNode } from 'react'
import { Checkbox } from '@sharpening/core/components/checkbox'
import { FieldDescription, FieldError } from '@sharpening/core/components/field'
import { Label } from '@sharpening/core/components/label'
import { cn } from '@sharpening/core/lib/cn'
import { joinIds } from '@shared/ui/join-ids'

export type CheckboxFieldProps = Omit<ComponentProps<typeof Checkbox>, 'checked' | 'onCheckedChange'> & {
    label: ReactNode
    description?: ReactNode
    error?: string
    checked: boolean
    onCheckedChange: (checked: boolean) => void
    fieldClassName?: string
}

export const CheckboxField: FC<CheckboxFieldProps> = ({
    'id': givenId,
    label,
    description,
    error,
    onCheckedChange,
    'aria-describedby': describedBy,
    className,
    fieldClassName,
    ...props
}) => {
    const generatedId = useId()

    const id = givenId ?? generatedId
    const descriptionId = `${id}-hint`
    const errorId = `${id}-error`

    return (
        <div data-slot='checkbox-field' className={cn('flex min-w-0 items-start', fieldClassName)}>
            <Checkbox
                aria-invalid={error ? true : undefined}
                {...props}
                id={id}
                aria-describedby={joinIds(describedBy, Boolean(description) && descriptionId, Boolean(error) && errorId)}
                onCheckedChange={(checked) => onCheckedChange(checked === true)}
                className={cn('aria-invalid:border-destructive aria-invalid:focus-visible:border-ring', className)}
            />
            <div className='flex min-w-0 flex-col items-start gap-1 *:ps-2 peer-disabled:opacity-40'>
                <Label
                    htmlFor={id}
                    className='block cursor-pointer leading-4 font-normal text-muted-foreground [&_svg]:me-1.5 [&_svg]:inline-block [&_svg]:size-3 [&_svg]:align-[-0.125em]'>
                    {label}
                </Label>
                {description ? <FieldDescription id={descriptionId}>{description}</FieldDescription> : null}
                <FieldError id={errorId} className='leading-4'>
                    {error}
                </FieldError>
            </div>
        </div>
    )
}
