'use client'

import type { FC, PropsWithChildren } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { useBlockFileNavigation } from '@features/storage/drop-zone/use-block-file-navigation'
import { useFileDrop } from '@shared/hooks/use-file-drop'
import { FileDropOverlay } from '@shared/ui/file-drop-overlay'

export type DropZoneProps = PropsWithChildren<{ title: string; className?: string; onDrop: (files: File[]) => void }>

/** Takes files dropped on its content. While it is on the screen, files dropped anywhere else are ignored instead of opened by the browser. */
export const DropZone: FC<DropZoneProps> = ({ title, className, onDrop, children }) => {
    const { isDragging, dropTargetProps } = useFileDrop({ onDrop })
    useBlockFileNavigation()

    return (
        <div {...dropTargetProps} className={cn('relative', className)}>
            {children}
            <FileDropOverlay isDragging={isDragging} title={title} />
        </div>
    )
}
