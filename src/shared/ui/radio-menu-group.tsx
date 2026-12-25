'use client'

import type { ReactNode } from 'react'
import { DropdownMenuRadioGroup, DropdownMenuRadioItem } from '@sharpening/core/components/dropdown-menu'

export type RadioMenuOption<T extends string> = { value: T; label: ReactNode; lang?: string }
export type RadioMenuGroupProps<T extends string> = {
    'value': T
    'options': readonly RadioMenuOption<T>[]
    'onChange': (value: T) => void
    'aria-label'?: string
    'aria-labelledby'?: string
}

export const RadioMenuGroup = <T extends string>({ value, options, onChange, ...props }: RadioMenuGroupProps<T>) => {
    const handleValueChange = (nextValue: string) => {
        const option = options.find((item) => item.value === nextValue)
        if (option && option.value !== value) onChange(option.value)
    }

    return (
        <DropdownMenuRadioGroup data-slot='radio-menu-group' value={value} onValueChange={handleValueChange} {...props}>
            {options.map((option) => (
                <DropdownMenuRadioItem key={option.value} value={option.value} lang={option.lang}>
                    {option.label}
                </DropdownMenuRadioItem>
            ))}
        </DropdownMenuRadioGroup>
    )
}
