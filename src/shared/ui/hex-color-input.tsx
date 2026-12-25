'use client'

import { type FC, type KeyboardEvent, useEffect, useEffectEvent, useRef, useState } from 'react'
import { Input } from '@sharpening/core/components/input'
import { cn } from '@sharpening/core/lib/cn'
import { normalizeHexColor } from '@shared/lib/hex-color'
import { isConfirmEnter } from '@shared/lib/keyboard'

export type HexColorInputProps = {
    id?: string
    value: string
    label: string
    pickerLabel: string
    placeholder?: string
    onCommit: (hex: string) => void
    onPreview?: (hex: string) => void
    className?: string
}

const DEFAULT_PICKER_COLOR = '#000000'

/**
 * Hex text input with the native color input. The text is committed on Enter, on blur and when the input is removed, the native color once its picker is done.
 * `onPreview` receives the colors passed on the way. A wrong text goes back to `value`.
 */
export const HexColorInput: FC<HexColorInputProps> = ({ id, value, label, pickerLabel, placeholder, onCommit, onPreview, className }) => {
    const pickerRef = useRef<HTMLInputElement>(null)
    const [draft, setDraft] = useState<{ text: string; baseValue: string } | null>(null)
    const [pickerColor, setPickerColor] = useState<string | null>(null)

    const currentColor = normalizeHexColor(value)
    const draftText = draft?.baseValue === value ? draft.text : null

    const commitText = () => {
        if (draftText === null) return

        const nextColor = normalizeHexColor(draftText)
        setDraft(null)
        if (nextColor && nextColor !== currentColor) onCommit(nextColor)
    }

    const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (!isConfirmEnter(event)) return

        event.preventDefault()
        commitText()
    }

    const previewColor = (color: string) => {
        setPickerColor(color)
        onPreview?.(color)
    }

    const commitPickerColor = useEffectEvent((color: string) => {
        setPickerColor(null)
        onCommit(color)
    })
    const commitRemovedText = useEffectEvent(commitText)

    useEffect(() => {
        const picker = pickerRef.current
        if (!picker) return

        const handleChange = () => commitPickerColor(picker.value)
        picker.addEventListener('change', handleChange)
        return () => picker.removeEventListener('change', handleChange)
    }, [])

    useEffect(() => () => commitRemovedText(), [])

    return (
        <div data-slot='hex-color-input' className={cn('flex min-w-0 items-center gap-1.5', className)}>
            <input
                ref={pickerRef}
                type='color'
                value={pickerColor ?? currentColor ?? DEFAULT_PICKER_COLOR}
                aria-label={pickerLabel}
                onInput={(event) => previewColor(event.currentTarget.value)}
                className='size-8 shrink-0 cursor-pointer rounded-sm border border-input bg-transparent p-1 outline-none focus-visible:border-ring'
            />
            <Input
                id={id}
                value={draftText ?? value}
                aria-label={label}
                placeholder={placeholder}
                autoComplete='off'
                spellCheck={false}
                onChange={(event) => setDraft({ text: event.target.value, baseValue: value })}
                onBlur={commitText}
                onKeyDown={handleKeyDown}
                className='min-w-0 flex-1 font-mono'
            />
        </div>
    )
}
