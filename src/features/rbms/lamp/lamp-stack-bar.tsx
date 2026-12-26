import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { type AssistGrade, type ClearLamp, lampBackground, lampKey, lampLabel } from '@shared/rbms/constants/clear-lamp'
import { formatCount } from '@shared/ui/format-count'

export type LampCount = { lamp: ClearLamp; assistGrade?: AssistGrade; count: number }
export type LampStackBarProps = { lamps: readonly LampCount[]; className?: string }

/** One bar divided by how many charts have each lamp. Its name lists every count. */
export const LampStackBar: FC<LampStackBarProps> = ({ lamps, className }) => (
    <div
        data-slot='lamp-stack-bar'
        role='img'
        aria-label={lamps.map(({ lamp, assistGrade, count }) => `${lampLabel(lamp, assistGrade)} ${formatCount(count)}`).join(', ')}
        className={cn('flex h-3 min-w-0 gap-px overflow-hidden bg-foreground/40 p-px', className)}>
        {lamps
            .filter(({ count }) => count > 0)
            .map(({ lamp, assistGrade, count }) => (
                <span
                    key={lampKey(lamp, assistGrade)}
                    className='min-w-0.5 basis-0'
                    style={{ flexGrow: count, background: lampBackground(lamp, assistGrade) }}
                />
            ))}
    </div>
)
