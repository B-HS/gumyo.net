'use client'

import { type FC, type ReactNode, useId } from 'react'
import { Field, FieldDescription, FieldLabel } from '@sharpening/core/components/field'
import { RadioGroup, RadioGroupItem } from '@sharpening/core/components/radio-group'

export type ChoiceFieldProps = {
    label: string
    options: readonly { value: string; label: string }[]
    value: string
    onChange: (value: string) => void
    onBlur?: () => void
    hint?: ReactNode
    /** Columns of the grid. */
    className?: string
}

const CHOICE_CLASS_NAME =
    'flex h-9 items-center gap-2 border border-border px-2.5 text-xs whitespace-nowrap tabular-nums transition-colors hover:bg-muted/60 has-data-[state=checked]:bg-muted/60'

/** Labeled group of boxes to choose one of. The hint is read out when it changes with the choice. */
export const ChoiceField: FC<ChoiceFieldProps> = ({ label, options, value, onChange, onBlur, hint, className }) => {
    const id = useId()

    const labelId = `${id}-label`
    const hintId = `${id}-hint`

    return (
        <Field>
            <FieldLabel id={labelId} asChild>
                <span>{label}</span>
            </FieldLabel>
            <RadioGroup
                value={value}
                aria-labelledby={labelId}
                aria-describedby={hint ? hintId : undefined}
                onValueChange={onChange}
                onBlur={onBlur}
                className={className}>
                {options.map((option) => (
                    <label key={option.value} className={CHOICE_CLASS_NAME}>
                        <RadioGroupItem value={option.value} />
                        {option.label}
                    </label>
                ))}
            </RadioGroup>
            {hint ? (
                <FieldDescription id={hintId} role='status'>
                    {hint}
                </FieldDescription>
            ) : null}
        </Field>
    )
}
