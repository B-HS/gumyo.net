import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { type AssistGrade, type ClearLamp, lampBackground } from '@shared/rbms/constants/clear-lamp'

export type LampSwatchProps = { lamp: ClearLamp; assistGrade?: AssistGrade; className?: string }

export const LampSwatch: FC<LampSwatchProps> = ({ lamp, assistGrade, className }) => (
    <span
        data-slot='lamp-swatch'
        aria-hidden='true'
        className={cn('inline-block size-2.5 shrink-0 border border-foreground/40', className)}
        style={{ background: lampBackground(lamp, assistGrade) }}
    />
)
