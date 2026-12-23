import type { FC } from 'react'
import type { KleKey } from '@entities/kle/types'
import { setLabelSlot } from '@lib/kle-field'
import { Button } from '@sharpening/core/components/button'
import { Input } from '@sharpening/core/components/input'
import { Popover, PopoverContent, PopoverTrigger } from '@sharpening/core/components/popover'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@sharpening/core/components/select'
import { HexColorInput } from '@features/keyboard/key-appearance-fields'

const TOP_FACE_SLOTS = [0, 1, 2, 3, 4, 5, 6, 7, 8]
const FRONT_FACE_SLOTS = [9, 10, 11]
const SIZE_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9]
const INHERIT_VALUE = 'inherit'

type LegendCellProps = {
    kleKey: KleKey
    slot: number
    onUpdateSelected: (updater: (key: KleKey) => KleKey) => void
}

const LegendCell: FC<LegendCellProps> = ({ kleKey, slot, onUpdateSelected }) => {
    const label = kleKey.labels[slot] ?? ''
    const slotColor = kleKey.textColor[slot] ?? null
    const slotSize = kleKey.textSize[slot] ?? null
    const effectiveColor = slotColor ?? kleKey.defaults.textColor

    const commitLabel = (raw: string) => {
        const next = raw === '' ? null : raw
        if (next !== (kleKey.labels[slot] ?? null)) onUpdateSelected((key) => ({ ...key, labels: setLabelSlot(key.labels, slot, next) }))
    }

    return (
        <div className='flex min-w-0 flex-col border-e border-b border-border'>
            <Input
                key={label}
                defaultValue={label}
                spellCheck={false}
                aria-label={`Legend ${slot}`}
                onBlur={(event) => commitLabel(event.target.value)}
                onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
                className='rounded-none border-0 px-1 text-center focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset'
            />
            <div className='flex items-center gap-1 px-1.5 pb-1.5'>
                <Popover>
                    <PopoverTrigger asChild>
                        <button
                            type='button'
                            aria-label={`Legend ${slot} color`}
                            className='size-5 shrink-0 rounded-sm border border-border outline-none focus-visible:border-ring'
                            style={{ backgroundColor: effectiveColor }}
                        />
                    </PopoverTrigger>
                    <PopoverContent align='start' className='flex w-52 flex-col gap-2 p-2'>
                        <HexColorInput
                            value={effectiveColor}
                            onCommit={(hex) => onUpdateSelected((key) => ({ ...key, textColor: setLabelSlot(key.textColor, slot, hex) }))}
                        />
                        {slotColor !== null && (
                            <Button
                                type='button'
                                variant='ghost'
                                size='xs'
                                className='w-full font-normal text-muted-foreground'
                                onClick={() => onUpdateSelected((key) => ({ ...key, textColor: setLabelSlot(key.textColor, slot, null) }))}>
                                Reset to default
                            </Button>
                        )}
                    </PopoverContent>
                </Popover>
                <Select
                    value={slotSize === null ? INHERIT_VALUE : String(slotSize)}
                    onValueChange={(next) =>
                        onUpdateSelected((key) => ({
                            ...key,
                            textSize: setLabelSlot(key.textSize, slot, next === INHERIT_VALUE ? null : Number(next)),
                        }))
                    }>
                    <SelectTrigger className='h-5 min-w-0 flex-1 gap-0.5 px-1 text-2xs [&_svg]:size-3'>
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value={INHERIT_VALUE} className='text-xs'>
                            Auto
                        </SelectItem>
                        {SIZE_OPTIONS.map((size) => (
                            <SelectItem key={size} value={String(size)} className='text-xs'>
                                {size}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
        </div>
    )
}

type KeyLegendGridProps = {
    kleKey: KleKey
    onUpdateSelected: (updater: (key: KleKey) => KleKey) => void
}

export const KeyLegendGrid: FC<KeyLegendGridProps> = ({ kleKey, onUpdateSelected }) => {
    const clearFace = (slots: number[]) =>
        onUpdateSelected((key) => {
            let labels = key.labels
            let textColor = key.textColor
            let textSize = key.textSize
            for (const slot of slots) {
                labels = setLabelSlot(labels, slot, null)
                textColor = setLabelSlot(textColor, slot, null)
                textSize = setLabelSlot(textSize, slot, null)
            }
            return { ...key, labels, textColor, textSize }
        })

    return (
        <div className='overflow-hidden'>
            <div>
                <div className='flex h-8 items-center justify-between border-b border-border ps-3 pe-1'>
                    <span className='text-2xs text-muted-foreground'>Top face</span>
                    <Button
                        type='button'
                        variant='ghost'
                        size='xs'
                        className='font-normal text-muted-foreground'
                        onClick={() => clearFace(TOP_FACE_SLOTS)}>
                        Clear all
                    </Button>
                </div>
                <div className='-me-px grid grid-cols-3'>
                    {TOP_FACE_SLOTS.map((slot) => (
                        <LegendCell key={slot} kleKey={kleKey} slot={slot} onUpdateSelected={onUpdateSelected} />
                    ))}
                </div>
            </div>
            <div>
                <div className='flex h-8 items-center justify-between border-b border-border ps-3 pe-1'>
                    <span className='text-2xs text-muted-foreground'>Front face</span>
                    <Button
                        type='button'
                        variant='ghost'
                        size='xs'
                        className='font-normal text-muted-foreground'
                        onClick={() => clearFace(FRONT_FACE_SLOTS)}>
                        Clear all
                    </Button>
                </div>
                <div className='-me-px grid grid-cols-3'>
                    {FRONT_FACE_SLOTS.map((slot) => (
                        <LegendCell key={slot} kleKey={kleKey} slot={slot} onUpdateSelected={onUpdateSelected} />
                    ))}
                </div>
            </div>
        </div>
    )
}
