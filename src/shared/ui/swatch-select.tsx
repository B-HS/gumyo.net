'use client'

import type { ComponentProps, FC } from 'react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@sharpening/core/components/select'
import { cn } from '@sharpening/core/lib/cn'
import { ColorSwatch, type ColorSwatchProps } from '@shared/ui/color-swatch'

export type SwatchSelectOption = { value: string; label: string; swatch: Pick<ColorSwatchProps, 'className' | 'style'> }

export type SwatchSelectProps = Pick<
    ComponentProps<typeof SelectTrigger>,
    'id' | 'aria-label' | 'aria-invalid' | 'aria-describedby' | 'className'
> & {
    options: readonly SwatchSelectOption[]
    value: string
    onValueChange: (value: string) => void
    placeholder?: string
    isDisabled?: boolean
}

const UNSELECTED_VALUE = ''

export const SwatchSelect: FC<SwatchSelectProps> = ({
    options,
    value,
    onValueChange,
    placeholder,
    isDisabled = false,
    className,
    ...triggerProps
}) => {
    const hasOption = (optionValue: string) => options.some((option) => option.value === optionValue)

    return (
        <Select
            value={hasOption(value) ? value : UNSELECTED_VALUE}
            onValueChange={(nextValue) => hasOption(nextValue) && onValueChange(nextValue)}
            disabled={isDisabled}>
            <SelectTrigger data-slot='swatch-select' {...triggerProps} className={cn('max-md:text-base [&>span]:min-w-0', className)}>
                <SelectValue placeholder={placeholder} />
            </SelectTrigger>
            <SelectContent className='max-w-(--radix-select-content-available-width)'>
                {options.map(({ value: optionValue, label, swatch }) => (
                    <SelectItem key={optionValue} value={optionValue} className='[&>span]:min-w-0'>
                        <span className='flex min-w-0 items-center gap-2'>
                            <ColorSwatch {...swatch} />
                            <span className='truncate leading-normal'>{label}</span>
                        </span>
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    )
}
