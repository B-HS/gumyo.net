import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { LampSwatchProps } from '@features/rbms/lamp/lamp-swatch'
import { lampBackground } from '@shared/rbms/constants/clear-lamp'

export type LampStripProps = LampSwatchProps

/** Lamp at the start of a row or card, as high as the row. It has no name, so write `lampLabel` in the row. */
export const LampStrip: FC<LampStripProps> = ({ lamp, assistGrade, className }) => (
    <span
        data-slot='lamp-strip'
        aria-hidden='true'
        className={cn('rbms-lamp w-1.25 shrink-0 self-stretch', className)}
        style={{ background: lampBackground(lamp, assistGrade) }}
    />
)
