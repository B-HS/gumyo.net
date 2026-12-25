import type { FC, PropsWithChildren } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { SITE_TRACK } from '@shared/constants/site-track'

const POSITION_TRACK = {
    'last': SITE_TRACK.TEXT,
    'second-last': SITE_TRACK.ICON,
    'third-last': SITE_TRACK.TEXT,
} as const

export type PageBarEndPosition = keyof typeof POSITION_TRACK

type PageBarEndCellProps = PropsWithChildren<{ position: PageBarEndPosition }>

export const PageBarEndCell: FC<PageBarEndCellProps> = ({ position, children }) => (
    <div
        data-slot='page-bar-end-cell'
        data-position={position}
        className={cn('flex shrink-0 items-stretch border-s border-border *:min-w-0! *:flex-1 *:border-s-0!', POSITION_TRACK[position])}>
        {children}
    </div>
)
