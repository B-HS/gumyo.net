import type { ComponentProps, FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'

export type ColorSwatchProps = ComponentProps<'span'> & { size?: 8 | 10 }

const SIZE_CLASS_NAMES = { 8: 'size-2', 10: 'size-2.5' } as const satisfies Record<NonNullable<ColorSwatchProps['size']>, string>

export const ColorSwatch: FC<ColorSwatchProps> = ({ size = 10, className, ...props }) => (
    <span
        data-slot='color-swatch'
        aria-hidden='true'
        className={cn('block shrink-0 border border-muted-foreground', SIZE_CLASS_NAMES[size], className)}
        {...props}
    />
)
