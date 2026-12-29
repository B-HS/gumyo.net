import type { FC } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { cn } from '@sharpening/core/lib/cn'
import type { MemoOption } from '@entities/memo/database/database.schema'
import { OPTION_COLOR_CLASS } from '@features/memo/database/option-color.constant'
import { ColorSwatch } from '@shared/ui/color-swatch'

type OptionChipProps = { option: Pick<MemoOption, 'name' | 'color'>; className?: string }

/** An option of a property. The square has its color, and the name says the same without it. */
export const OptionChip: FC<OptionChipProps> = ({ option: { name, color }, className }) => (
    <Badge data-slot='option-chip' variant='outline' className={cn('min-w-0 shrink-0 gap-1.5', className)}>
        <ColorSwatch size={8} className={cn('border-0', OPTION_COLOR_CLASS[color ?? 'gray'])} />
        <span className='truncate leading-normal'>{name}</span>
    </Badge>
)
