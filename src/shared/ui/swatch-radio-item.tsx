'use client'

import type { ComponentProps, FC } from 'react'
import { RadioGroupItem } from '@sharpening/core/components/radio-group'
import { cn } from '@sharpening/core/lib/cn'

export type SwatchRadioItemProps = ComponentProps<typeof RadioGroupItem> & { label: string }

export const SwatchRadioItem: FC<SwatchRadioItemProps> = ({ label, className, ...props }) => (
    <RadioGroupItem
        data-slot='swatch-radio-item'
        aria-label={label}
        {...props}
        className={cn(
            'size-6 border-transparent bg-clip-content p-px data-[state=checked]:border-transparent data-[state=checked]:ring-1 data-[state=checked]:ring-foreground data-[state=checked]:ring-offset-2 data-[state=checked]:ring-offset-popover [&>[data-slot=radio-group-indicator]]:hidden',
            className,
        )}
    />
)
