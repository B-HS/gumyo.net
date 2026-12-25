import type { FC, ReactNode } from 'react'
import { cn } from '@sharpening/core/lib/cn'

export type SplitViewProps = { list: ReactNode; detail: ReactNode; isDetailOpen: boolean }

/**
 * List and detail side by side from 1024px. Below that only one of them is shown: the detail when `isDetailOpen`, otherwise the list.
 */
export const SplitView: FC<SplitViewProps> = ({ list, detail, isDetailOpen }) => (
    <div data-slot='split-view' className='flex min-w-0 flex-1 md:min-h-0'>
        <div
            data-slot='split-view-list'
            className={cn('flex min-w-0 flex-1 md:min-h-0 lg:w-90 lg:flex-none lg:border-e lg:border-border', isDetailOpen && 'max-lg:hidden')}>
            {list}
        </div>
        <div data-slot='split-view-detail' className={cn('flex min-w-0 flex-1 md:min-h-0', !isDetailOpen && 'max-lg:hidden')}>
            {detail}
        </div>
    </div>
)
