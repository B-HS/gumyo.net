'use client'

import { useId, useRef, type FC } from 'react'
import { Field, FieldLabel } from '@sharpening/core/components/field'
import { Slider } from '@sharpening/core/components/slider'
import { cn } from '@sharpening/core/lib/cn'

export type LabeledSliderProps = {
    label: string
    value: number
    display: string
    min: number
    max: number
    step: number
    disabled?: boolean
    hasRangeFill?: boolean
    onChange: (value: number) => void
    onCommit?: (value: number) => void
}

const THUMB_FOCUS_CLASS_NAME =
    '[&_[role=slider]:focus-visible]:outline-1 [&_[role=slider]:focus-visible]:outline-solid [&_[role=slider]:focus-visible]:outline-offset-2 [&_[role=slider]:focus-visible]:outline-ring'

const VERTICAL_SCROLL_STYLE = { touchAction: 'pan-y' } as const

export const LabeledSlider: FC<LabeledSliderProps> = ({
    label,
    value,
    display,
    min,
    max,
    step,
    disabled = false,
    hasRangeFill = true,
    onChange,
    onCommit,
}) => {
    const valueBeforePressRef = useRef(value)

    const labelId = useId()

    const rememberValue = () => {
        valueBeforePressRef.current = value
    }

    return (
        <Field data-slot='labeled-slider' className='min-w-0'>
            <div className={cn('flex items-center justify-between gap-3', disabled && 'opacity-40')}>
                <FieldLabel asChild className='-my-0.5 min-w-0 leading-4'>
                    <span id={labelId}>{label}</span>
                </FieldLabel>
                <span className={cn('shrink-0 font-mono text-2xs leading-none tabular-nums', value === 0 && 'text-muted-foreground')}>{display}</span>
            </div>
            <Slider
                aria-labelledby={labelId}
                value={[value]}
                min={min}
                max={max}
                step={step}
                disabled={disabled}
                style={VERTICAL_SCROLL_STYLE}
                onValueChange={([nextValue = value]) => onChange(nextValue)}
                onValueCommit={([nextValue = value]) => onCommit?.(nextValue)}
                onPointerDownCapture={rememberValue}
                onPointerCancel={disabled ? undefined : () => onChange(valueBeforePressRef.current)}
                className={cn('h-4', THUMB_FOCUS_CLASS_NAME, !hasRangeFill && '[&_[data-slot=slider-range]]:hidden')}
            />
        </Field>
    )
}
