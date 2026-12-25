import type { ZoomLevel } from '@features/storage/zoom-level/use-zoom-level'

type ZoomStyle = { grid: string; icon: string; thumbnail: string; thumbnailSize: number; name: string }

export const ZOOM_STYLE = {
    1: { grid: 'grid-cols-[repeat(auto-fill,minmax(80px,1fr))]', icon: 'size-6', thumbnail: 'size-8', thumbnailSize: 32, name: 'text-2xs' },
    2: { grid: 'grid-cols-[repeat(auto-fill,minmax(100px,1fr))]', icon: 'size-7', thumbnail: 'size-10', thumbnailSize: 40, name: 'text-2xs' },
    3: { grid: 'grid-cols-[repeat(auto-fill,minmax(120px,1fr))]', icon: 'size-8', thumbnail: 'size-12', thumbnailSize: 48, name: 'text-xs' },
    4: { grid: 'grid-cols-[repeat(auto-fill,minmax(160px,1fr))]', icon: 'size-10', thumbnail: 'size-14', thumbnailSize: 56, name: 'text-xs' },
    5: { grid: 'grid-cols-[repeat(auto-fill,minmax(200px,1fr))]', icon: 'size-12', thumbnail: 'size-16', thumbnailSize: 64, name: 'text-sm' },
} as const satisfies Record<ZoomLevel, ZoomStyle>
