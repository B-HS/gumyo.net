'use client'

import type { FC } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { PageFrame } from '@features/app-shell/page-frame'
import { ConsoleTabs } from '@features/gumyo/console-tabs/console-tabs'
import { useConsoleTabs } from '@features/gumyo/console-tabs/console-viewer-context'
import { FilterBar } from '@shared/ui/filter-bar'
import { ListSkeleton } from '@shared/ui/list-skeleton'

const ROW_COUNT = 12

/** First load of a console screen. A list already shows its title and tabs, so that they stay in place when the rows arrive. */
export const ConsoleLoading: FC = () => {
    const location = useConsoleTabs()
    const isList = location?.isTabRoot === true

    return (
        <PageFrame
            title={isList ? location.tab.label : undefined}
            trail={isList ? null : <Skeleton className='h-3 w-24' />}
            toolbar={
                <>
                    {isList ? <ConsoleTabs /> : null}
                    <FilterBar className='items-center px-3.5'>
                        <Skeleton className='h-3 w-40' />
                    </FilterBar>
                </>
            }>
            <ListSkeleton label='불러오는 중' count={ROW_COUNT} hasTrailing />
        </PageFrame>
    )
}
