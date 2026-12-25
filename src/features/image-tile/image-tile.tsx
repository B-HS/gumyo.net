import type { ComponentProps, FC } from 'react'
import { MediaImage } from '@sharpening/core/components/media-image'
import { cn } from '@sharpening/core/lib/cn'
import type { getImageSource } from '@shared/lib/image/get-image-source'

export type ImageTileProps = Omit<ComponentProps<'button'>, 'children' | 'aria-label'> & {
    label: string
    source: ReturnType<typeof getImageSource>
    fallbackLabel: string
}

/**
 * Square image button of a library. Build `source` with `getImageSource` and the `sizes` the tile is shown at.
 */
export const ImageTile: FC<ImageTileProps> = ({ label, source, fallbackLabel, className, ...props }) => (
    <button
        type='button'
        data-slot='image-tile'
        {...props}
        aria-label={label}
        className={cn(
            'group relative block aspect-square w-full overflow-hidden bg-sidebar outline-none after:pointer-events-none after:absolute after:inset-0 after:ring-ring after:ring-inset focus-visible:after:ring-1 disabled:pointer-events-none disabled:*:opacity-40 data-[state=open]:after:ring-1',
            className,
        )}>
        <MediaImage
            {...source}
            alt=''
            fallbackLabel={fallbackLabel}
            containerClassName='size-full min-h-0 [&[role=img]]:p-1'
            className='size-full object-cover group-hover:opacity-80'
        />
    </button>
)
