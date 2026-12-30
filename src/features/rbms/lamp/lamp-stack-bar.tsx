import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { type AssistGrade, type ClearLamp, lampBackground, lampKey, lampLabel } from '@shared/rbms/constants/clear-lamp'
import { StackBar } from '@shared/ui/stack-bar'

export type LampCount = { lamp: ClearLamp; assistGrade?: AssistGrade; count: number }
export type LampStackBarProps = { lamps: readonly LampCount[]; className?: string }

/** One bar divided by how many charts have each lamp. Its name lists every count. */
export const LampStackBar: FC<LampStackBarProps> = ({ lamps, className }) => (
    <StackBar
        pieces={lamps.map(({ lamp, assistGrade, count }) => ({
            key: lampKey(lamp, assistGrade),
            label: lampLabel(lamp, assistGrade),
            count,
            background: lampBackground(lamp, assistGrade),
        }))}
        className={cn('h-3', className)}
    />
)
