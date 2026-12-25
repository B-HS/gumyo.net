'use client'

import type { FC } from 'react'
import { Field, FieldLabel } from '@sharpening/core/components/field'
import { RadioGroup } from '@sharpening/core/components/radio-group'
import { BADGE_SWATCHES } from '@features/badge/badge-editor/badge-swatch.constant'
import { SwatchRadioItem } from '@shared/ui/swatch-radio-item'

type BadgeColorFieldProps = {
    label: string
    value: string
    onChange: (color: string) => void
}

const SWATCH_CLASS_NAME = 'border-muted-foreground data-[state=checked]:border-muted-foreground data-[state=checked]:ring-offset-card'

export const BadgeColorField: FC<BadgeColorFieldProps> = ({ label, value, onChange }) => {
    const isListed = BADGE_SWATCHES.some((swatch) => swatch.value === value)
    const swatches = isListed ? BADGE_SWATCHES : [{ value, label: `Custom color ${value}` }, ...BADGE_SWATCHES]

    return (
        <Field data-slot='badge-color-field' className='min-w-0'>
            <FieldLabel asChild>
                <span>{label}</span>
            </FieldLabel>
            <RadioGroup value={value} onValueChange={onChange} aria-label={label} className='flex flex-wrap gap-1'>
                {swatches.map((swatch) => (
                    <SwatchRadioItem
                        key={swatch.value}
                        value={swatch.value}
                        label={swatch.label}
                        style={{ backgroundColor: swatch.value }}
                        className={SWATCH_CLASS_NAME}
                    />
                ))}
            </RadioGroup>
        </Field>
    )
}
