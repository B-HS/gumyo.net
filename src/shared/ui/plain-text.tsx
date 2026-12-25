import type { ComponentProps, FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'

export type PlainTextProps = ComponentProps<'p'>

export const PlainText: FC<PlainTextProps> = ({ className, ...props }) => (
    <p data-slot='plain-text' className={cn('min-w-0 whitespace-pre-wrap wrap-anywhere', className)} {...props} />
)
