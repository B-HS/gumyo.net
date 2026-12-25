import { CloudUpload } from 'lucide-react'
import type { FC } from 'react'
import { EmptyState } from '@shared/ui/empty-state'

export type FileDropOverlayProps = { isDragging: boolean; title: string; description?: string }

/**
 * Covers its `relative` parent while files are dragged over it. The parent owns the drop handlers.
 */
export const FileDropOverlay: FC<FileDropOverlayProps> = ({ isDragging, title, description }) =>
    isDragging ? (
        <div data-slot='file-drop-overlay' className='pointer-events-none absolute inset-0 z-10 flex flex-col'>
            <EmptyState hasReticle title={title} description={description} icon={<CloudUpload />} className='min-h-0 bg-background/90' />
        </div>
    ) : null
