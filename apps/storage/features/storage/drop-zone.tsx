'use client'

import { type DragEvent, type FC, type PropsWithChildren, useState } from 'react'
import { CloudArrowUpIcon } from '@phosphor-icons/react'
import { Empty } from '@sharpening/core/components/empty'
import { useT } from '@shared/provider/i18n-provider'
import { cn } from '@shared/util/utils'

type DropZoneProps = PropsWithChildren<{
    onDrop: (files: File[]) => void
    className?: string
}>

const DropZone: FC<DropZoneProps> = ({ onDrop, className, children }) => {
    const [isDragging, setIsDragging] = useState(false)
    const { t } = useT()

    const handleDragOver = (e: DragEvent) => {
        e.preventDefault()
        setIsDragging(true)
    }

    const handleDragLeave = (e: DragEvent) => {
        e.preventDefault()
        setIsDragging(false)
    }

    const handleDrop = (e: DragEvent) => {
        e.preventDefault()
        setIsDragging(false)
        const files = Array.from(e.dataTransfer.files)
        if (files.length > 0) onDrop(files)
    }

    return (
        <div onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop} className={cn('relative', className)}>
            {children}
            {isDragging && (
                <Empty
                    title={t.dropFiles}
                    icon={<CloudArrowUpIcon aria-hidden='true' className='size-6' />}
                    hasReticle
                    className='pointer-events-none absolute inset-0 z-10 min-h-0 bg-background/90'
                />
            )}
        </div>
    )
}

export { DropZone }
