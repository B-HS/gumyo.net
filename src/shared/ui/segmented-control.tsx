'use client'

import type { ReactNode } from 'react'
import { ToggleGroup, ToggleGroupItem, type ToggleGroupProps } from '@sharpening/core/components/toggle-group'
import { cn } from '@sharpening/core/lib/cn'

export type SegmentedOption<T extends string> = { value: T; label: ReactNode; ariaLabel?: string; isDisabled?: boolean }

export type SegmentedControlProps<T extends string> = Pick<
    ToggleGroupProps,
    'variant' | 'size' | 'disabled' | 'className' | 'aria-label' | 'aria-labelledby'
> & {
    options: readonly SegmentedOption<T>[]
    value: T
    onChange: (value: T) => void
    columns?: 2 | 3 | 4
    isFullWidth?: boolean
    /** Selects an option as soon as the arrow keys reach it, like a native radio group. */
    isSelectedOnFocus?: boolean
    itemClassName?: string
}

const COLUMN_CLASS_NAME = { 2: 'grid-cols-2', 3: 'grid-cols-3', 4: 'grid-cols-4' } as const
const SHRINKING_ITEM_CLASS_NAME = 'min-w-0 px-1 whitespace-nowrap'

export const SegmentedControl = <T extends string>({
    options,
    value,
    onChange,
    variant,
    columns,
    isFullWidth = false,
    isSelectedOnFocus = false,
    className,
    itemClassName,
    ...props
}: SegmentedControlProps<T>) => {
    const handleValueChange = (nextValue: string) => {
        const nextOption = options.find((option) => option.value === nextValue)
        if (nextOption) onChange(nextOption.value)
    }

    return (
        <ToggleGroup
            {...props}
            type='single'
            data-slot='segmented-control'
            variant={variant}
            value={value}
            onValueChange={handleValueChange}
            className={cn(
                variant === 'flush' && !isFullWidth && 'shrink-0',
                isFullWidth && 'flex w-full',
                columns && ['grid h-auto rounded-none border-e-0 border-b-0', COLUMN_CLASS_NAME[columns]],
                className,
            )}>
            {options.map(({ value: optionValue, label, ariaLabel, isDisabled }) => (
                <ToggleGroupItem
                    key={optionValue}
                    value={optionValue}
                    aria-label={ariaLabel}
                    disabled={isDisabled}
                    onFocus={isSelectedOnFocus && optionValue !== value ? () => onChange(optionValue) : undefined}
                    className={cn(
                        isFullWidth && [SHRINKING_ITEM_CLASS_NAME, 'flex-1'],
                        columns && [SHRINKING_ITEM_CLASS_NAME, 'h-8 border-b last:border-e'],
                        itemClassName,
                    )}>
                    {typeof label === 'string' ? <span className='truncate leading-normal'>{label}</span> : label}
                </ToggleGroupItem>
            ))}
        </ToggleGroup>
    )
}
