'use client'

import type { FC } from 'react'
import { RadioGroup } from '@sharpening/core/components/radio-group'
import { EVENT_COLORS, isEventColor, type EventColor } from '@shared/constants/event-color'
import { SwatchRadioItem } from '@shared/ui/swatch-radio-item'

export type ColorPickerProps = {
    value?: string
    label: string
    optionLabels: Record<EventColor, string>
    onChange: (color: EventColor) => void
}

export const ColorPicker: FC<ColorPickerProps> = ({ value = '', label, optionLabels, onChange }) => (
    <RadioGroup
        data-slot='color-picker'
        value={value}
        onValueChange={(nextColor) => isEventColor(nextColor) && onChange(nextColor)}
        aria-label={label}
        className='flex flex-wrap gap-1.5'>
        {EVENT_COLORS.map((color) => (
            <SwatchRadioItem key={color} value={color} label={optionLabels[color]} className={color} />
        ))}
    </RadioGroup>
)
