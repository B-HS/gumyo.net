import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { LampSwatch, type LampSwatchProps } from '@features/rbms/lamp/lamp-swatch'
import { lampLabel } from '@shared/rbms/constants/clear-lamp'

export type LampLabelProps = LampSwatchProps

/** Colour and name of a lamp. The size of the text comes from around it. */
export const LampLabel: FC<LampLabelProps> = ({ lamp, assistGrade, className }) => (
    <span data-slot='lamp-label' className={cn('inline-flex min-w-0 items-center gap-1.5 whitespace-nowrap text-foreground', className)}>
        <LampSwatch lamp={lamp} assistGrade={assistGrade} />
        <span className='truncate leading-normal'>{lampLabel(lamp, assistGrade)}</span>
    </span>
)
