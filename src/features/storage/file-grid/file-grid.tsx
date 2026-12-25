import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { getItemId } from '@entities/drive/drive.util'
import { FileCard } from '@features/storage/file-grid/file-card'
import { ZOOM_STYLE } from '@features/storage/file-grid/zoom-level.constant'
import type { ItemViewProps } from '@features/storage/item-view/item-view.type'
import type { ZoomLevel } from '@features/storage/zoom-level/use-zoom-level'

export type FileGridProps = ItemViewProps & { zoomLevel: ZoomLevel }

export const FileGrid: FC<FileGridProps> = ({ items, zoomLevel, ...itemProps }) => (
    <div className='p-3'>
        <div className={cn('grid ps-px pt-px', ZOOM_STYLE[zoomLevel].grid)}>
            {items.map((item) => (
                <FileCard key={getItemId(item)} item={item} zoomLevel={zoomLevel} {...itemProps} />
            ))}
        </div>
    </div>
)
