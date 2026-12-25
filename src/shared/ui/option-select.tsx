import type { ChangeEvent, ComponentProps } from 'react'
import { NativeSelect } from '@sharpening/core/components/native-select'
import { cn } from '@sharpening/core/lib/cn'

export type OptionSelectOption<T extends string> = { value: T; label: string; isDisabled?: boolean }

export type OptionSelectProps<T extends string> = Omit<ComponentProps<typeof NativeSelect>, 'children' | 'value' | 'defaultValue' | 'onChange'> & {
    options: readonly OptionSelectOption<T>[]
    value: T | ''
    onValueChange: (value: T) => void
    placeholder?: string
    variant?: 'field' | 'bar'
    defaultOption?: T
}

const UNSELECTED_VALUE = ''
const BAR_CLASS_NAME = [
    'h-full w-auto max-w-32 min-w-23 shrink-0 border-e border-border hover:bg-muted/60 has-[select:disabled]:pointer-events-none',
    '[&>select]:h-full [&>select]:rounded-none [&>select]:border-0 [&>select]:ps-3 [&>select]:text-2xs [&>select]:font-medium md:[&>select]:pt-0.5',
    '[&>select]:focus-visible:ring-1 [&>select]:focus-visible:ring-ring [&>select]:focus-visible:ring-inset',
]

export const OptionSelect = <T extends string>({
    options,
    value,
    onValueChange,
    placeholder,
    variant = 'field',
    defaultOption,
    className,
    ...props
}: OptionSelectProps<T>) => {
    const selectedOption = options.find((option) => option.value === value)
    const isMuted = !selectedOption || selectedOption.value === defaultOption

    const handleChange = (event: ChangeEvent<HTMLSelectElement>) => {
        const nextOption = options.find((option) => option.value === event.target.value)
        if (nextOption) onValueChange(nextOption.value)
    }

    return (
        <NativeSelect
            data-slot='option-select'
            {...props}
            value={selectedOption?.value ?? UNSELECTED_VALUE}
            onChange={handleChange}
            className={cn('[&>select]:truncate', variant === 'bar' && BAR_CLASS_NAME, isMuted && '[&>select]:text-muted-foreground', className)}>
            {placeholder || !selectedOption ? (
                <option value={UNSELECTED_VALUE} disabled hidden={!placeholder}>
                    {placeholder}
                </option>
            ) : null}
            {options.map(({ value: optionValue, label, isDisabled }) => (
                <option key={optionValue} value={optionValue} disabled={isDisabled}>
                    {label}
                </option>
            ))}
        </NativeSelect>
    )
}
