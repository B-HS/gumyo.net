import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { KleKey } from '@entities/keyboard-studio/kle/types'
import { KeyLegendCell } from '@features/keyboard-studio/keyboard/key-legend-cell'
import { setLabelSlot } from '@shared/keyboard-studio/lib/kle-field'
import { BarButton } from '@shared/ui/bar-button'

type KeyLegendFaceProps = {
    title: string
    slots: readonly number[]
    kleKey: KleKey
    className?: string
    onUpdateSelected: (updater: (key: KleKey) => KleKey) => void
    onPreviewSelected?: (updater: ((key: KleKey) => KleKey) | null) => void
}

const clearSlot = (key: KleKey, slot: number): KleKey => ({
    ...key,
    labels: setLabelSlot(key.labels, slot, null),
    textColor: setLabelSlot(key.textColor, slot, null),
    textSize: setLabelSlot(key.textSize, slot, null),
})

export const KeyLegendFace: FC<KeyLegendFaceProps> = ({ title, slots, kleKey, className, onUpdateSelected, onPreviewSelected }) => (
    <>
        <div className='flex h-9 shrink-0 items-stretch border-b border-border'>
            <h3 className='flex min-w-0 flex-1 items-center px-3.5 text-2xs font-medium text-muted-foreground'>{title}</h3>
            <BarButton label='Clear all' aria-label={`Clear all, ${title}`} onClick={() => onUpdateSelected((key) => slots.reduce(clearSlot, key))} />
        </div>
        <div className={cn('grid grid-cols-3', className)}>
            {slots.map((slot) => (
                <KeyLegendCell key={slot} kleKey={kleKey} slot={slot} onUpdateSelected={onUpdateSelected} onPreviewSelected={onPreviewSelected} />
            ))}
        </div>
    </>
)
