import type { ComponentProps, FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { LineClipFrame } from '@shared/ui/line-clip-frame'

export type LineGridProps = ComponentProps<'ul'> & { frameClassName?: string }

export const LineGrid: FC<LineGridProps> = ({ className, frameClassName, ...props }) => (
    <LineClipFrame data-slot='line-grid' className={cn('bg-background', frameClassName)}>
        <ul {...props} className={cn('-me-px -mb-px grid grid-cols-1 *:border-e *:border-b *:border-border', className)} />
    </LineClipFrame>
)
