'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { RadioGroup } from '@sharpening/core/components/radio-group'
import { BODY_COLORS, type BodyColor } from '@entities/memo/body/body-style'
import { OPTION_COLOR_CLASS } from '@features/memo/database/option-color.constant'
import { SwatchRadioItem } from '@shared/ui/swatch-radio-item'

type ColorRowProps = {
    label: string
    /** What it is called when there is no color. */
    noneLabel: string
    value: BodyColor | null
    onChange: (color: BodyColor | null) => void
}

const NONE = 'none'
const NONE_CLASS = 'border-border bg-background bg-clip-border data-[state=checked]:border-border'

/** One line of colors to choose from. The first takes the color away. */
export const ColorRow: FC<ColorRowProps> = ({ label, noneLabel, value, onChange }) => {
    const t = useTranslations('memo')

    const handleChange = (next: string) => onChange(BODY_COLORS.find((color) => color === next) ?? null)

    return (
        <div className='flex flex-col gap-2'>
            <p aria-hidden='true' className='text-xs leading-4 font-medium'>
                {label}
            </p>
            <RadioGroup aria-label={label} value={value ?? NONE} onValueChange={handleChange} className='flex items-center justify-between gap-1'>
                <SwatchRadioItem value={NONE} label={noneLabel} className={NONE_CLASS} />
                {BODY_COLORS.map((color) => (
                    <SwatchRadioItem key={color} value={color} label={t(`database.color.${color}`)} className={OPTION_COLOR_CLASS[color]} />
                ))}
            </RadioGroup>
        </div>
    )
}
