import type { FC, PropsWithChildren } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { LineClipFrame } from '@shared/ui/line-clip-frame'

export type RowListProps = PropsWithChildren<{
    label?: string
    labelledBy?: string
    as?: 'ul' | 'ol'
    hasClosingLine?: boolean
    className?: string
    listClassName?: string
}>

export const RowList: FC<RowListProps> = ({ label, labelledBy, as: ListTag = 'ul', hasClosingLine = true, className, listClassName, children }) => (
    <LineClipFrame data-slot='row-list' className={cn(hasClosingLine && 'border-b border-border', className)}>
        <ListTag aria-label={label} aria-labelledby={labelledBy} className={cn('-mb-px flex flex-col bg-card', listClassName)}>
            {children}
        </ListTag>
    </LineClipFrame>
)
