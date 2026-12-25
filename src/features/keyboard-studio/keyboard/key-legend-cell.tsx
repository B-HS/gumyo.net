'use client'

import { type FC, type KeyboardEvent, useId } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Input } from '@sharpening/core/components/input'
import { Popover, PopoverContent, PopoverTrigger } from '@sharpening/core/components/popover'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@sharpening/core/components/select'
import type { KleKey } from '@entities/keyboard-studio/kle/types'
import { setLabelSlot } from '@shared/keyboard-studio/lib/kle-field'
import { isConfirmEnter } from '@shared/lib/keyboard'
import { FormField } from '@shared/ui/form-field'
import { HexColorInput } from '@shared/ui/hex-color-input'

type KeyLegendCellProps = {
    kleKey: KleKey
    slot: number
    onUpdateSelected: (updater: (key: KleKey) => KleKey) => void
    onPreviewSelected?: (updater: ((key: KleKey) => KleKey) | null) => void
}

const INHERIT_VALUE = 'inherit'
const TEXT_SIZES = ['1', '2', '3', '4', '5', '6', '7', '8', '9']

const handleLegendKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (isConfirmEnter(event)) event.currentTarget.blur()
}

export const KeyLegendCell: FC<KeyLegendCellProps> = ({ kleKey, slot, onUpdateSelected, onPreviewSelected }) => {
    const colorId = useId()

    const legend = kleKey.labels[slot] ?? ''
    const slotColor = kleKey.textColor[slot] ?? null
    const slotSize = kleKey.textSize[slot] ?? null
    const color = slotColor ?? kleKey.defaults.textColor

    const commitLegend = (text: string) => {
        if (text === legend) return
        onUpdateSelected((key) => ({ ...key, labels: setLabelSlot(key.labels, slot, text === '' ? null : text) }))
    }

    const createColorUpdater = (nextColor: string | null) => (key: KleKey) => ({
        ...key,
        textColor: setLabelSlot(key.textColor, slot, nextColor),
    })

    const handleSizeChange = (nextSize: string) =>
        onUpdateSelected((key) => ({
            ...key,
            textSize: setLabelSlot(key.textSize, slot, nextSize === INHERIT_VALUE ? null : Number(nextSize)),
        }))

    return (
        <div className='flex min-w-0 flex-col border-e border-b border-border nth-[3n]:border-e-0'>
            <Input
                key={legend}
                defaultValue={legend}
                autoComplete='off'
                spellCheck={false}
                aria-label={`Legend ${slot}`}
                onBlur={(event) => commitLegend(event.target.value)}
                onKeyDown={handleLegendKeyDown}
                className='rounded-none border-0 px-1 text-center focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset'
            />
            <div className='flex items-center gap-1 px-1.5 pb-1.5'>
                <Popover>
                    <PopoverTrigger asChild>
                        <Button
                            type='button'
                            variant='outline'
                            size='icon-xs'
                            aria-label={`Legend ${slot} color`}
                            style={{ backgroundColor: color }}
                            className='size-5 pointer-coarse:after:hidden'
                        />
                    </PopoverTrigger>
                    <PopoverContent align='start' className='flex w-52 flex-col gap-2 p-3'>
                        <FormField label='Legend color' htmlFor={colorId}>
                            <HexColorInput
                                id={colorId}
                                value={color}
                                label='Legend color'
                                pickerLabel='Legend color picker'
                                onPreview={(hex) => onPreviewSelected?.(createColorUpdater(hex))}
                                onCommit={(hex) => onUpdateSelected(createColorUpdater(hex))}
                            />
                        </FormField>
                        {slotColor === null ? null : (
                            <Button type='button' variant='ghost' size='sm' onClick={() => onUpdateSelected(createColorUpdater(null))}>
                                Reset to default
                            </Button>
                        )}
                    </PopoverContent>
                </Popover>
                <Select value={slotSize === null ? INHERIT_VALUE : String(slotSize)} onValueChange={handleSizeChange}>
                    <SelectTrigger aria-label={`Legend ${slot} size`} className='h-5 min-w-0 flex-1 gap-0.5 px-1 text-2xs [&_svg]:size-3'>
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value={INHERIT_VALUE}>Auto</SelectItem>
                        {TEXT_SIZES.map((size) => (
                            <SelectItem key={size} value={size}>
                                {size}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
        </div>
    )
}
