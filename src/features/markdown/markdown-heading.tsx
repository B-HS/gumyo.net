import type { ComponentProps, FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'

export type MarkdownHeadingProps = ComponentProps<'h2'> & { as: 'h2' | 'h3' | 'h4' | 'h5' | 'h6' }

export const MarkdownHeading: FC<MarkdownHeadingProps> = ({ as: HeadingTag, className, ...props }) => (
    <HeadingTag {...props} className={cn('group', className)} />
)
