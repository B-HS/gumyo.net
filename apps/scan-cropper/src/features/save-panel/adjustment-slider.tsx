'use client'

import type { ChangeEvent, FC } from 'react'

type AdjustmentSliderProps = {
    label: string
    value: number
    min: number
    max: number
    step: number
    display: string
    onChange: (value: number) => void
}

export const AdjustmentSlider: FC<AdjustmentSliderProps> = ({ label, value, min, max, step, display, onChange }) => {
    const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
        onChange(Number(event.target.value))
    }

    return (
        <div>
            <div className='mb-1 flex items-center justify-between gap-2'>
                <span className='text-[9px] font-medium tracking-[0.12em] text-muted-foreground uppercase'>{label}</span>
                <span className='font-mono text-[9px] text-muted-foreground'>{display}</span>
            </div>
            <input
                type='range'
                min={min}
                max={max}
                step={step}
                value={value}
                onChange={handleChange}
                aria-label={label}
                className='range-edge w-full'
            />
        </div>
    )
}
