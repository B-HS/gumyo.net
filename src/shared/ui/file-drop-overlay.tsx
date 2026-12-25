import { CloudUpload } from 'lucide-react'
import type { FC, ReactNode } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { EmptyState } from '@shared/ui/empty-state'

export type FileDropOverlayProps = { isDragging: boolean; title: string; description?: string; icon?: ReactNode; className?: string }

/**
 * Covers its `relative` parent while files are dragged over it. The parent owns the drop handlers.
 */
export const FileDropOverlay: FC<FileDropOverlayProps> = ({ isDragging, title, description, icon = <CloudUpload />, className }) =>
    isDragging ? (
        <div data-slot='file-drop-overlay' className={cn('pointer-events-none absolute inset-0 z-10 flex flex-col', className)}>
            <EmptyState hasReticle title={title} description={description} icon={icon} className='min-h-0 bg-background/90' />
        </div>
    ) : null
