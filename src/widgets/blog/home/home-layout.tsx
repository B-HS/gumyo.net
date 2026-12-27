import type { FC, ReactNode } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { SITE_SPLIT } from '@shared/constants/site-track'
import { HomeIntro } from '@widgets/blog/home/home-intro'
import { HOME_LEAD_ROWS_CLASS, HOME_REST_ROWS_CLASS, HOME_ROWS_CLASS, HOME_SHARED_ROWS_CLASS } from '@widgets/blog/home/home-layout.constant'

type HomeLayoutProps = {
    tagline: string
    /** Drawn twice, because the notices are beside the introduction on a narrow screen and in the column below it on a wide one. */
    renderNotice?: (className: string) => ReactNode
    latest: ReactNode
    more?: ReactNode
}

/** On a wide screen both columns share their rows, so the introduction ends on the line below the first row of posts. */
export const HomeLayout: FC<HomeLayoutProps> = ({ tagline, renderNotice, latest, more }) => {
    const hasMore = more !== undefined && more !== null
    const hasRest = hasMore || renderNotice !== undefined

    return (
        <div
            data-slot='home-layout'
            className={cn('flex flex-1 flex-col gap-px bg-border xl:grid [&>:last-child]:flex-1', SITE_SPLIT.XL_RAIL_CELL_GRID, HOME_ROWS_CLASS)}>
            <div
                data-slot='home-lead'
                className={cn(
                    'grid gap-px bg-border md:grid-cols-2 xl:col-start-1 xl:grid-cols-1',
                    hasRest ? [HOME_LEAD_ROWS_CLASS, 'xl:border-b xl:border-border'] : 'xl:row-span-full',
                )}>
                <HomeIntro tagline={tagline} />
                {renderNotice?.('xl:hidden')}
            </div>
            <div
                data-slot='home-latest-cell'
                className={cn('flex min-w-0 flex-col bg-background xl:col-start-2 xl:row-span-full', HOME_SHARED_ROWS_CLASS, !hasMore && 'flex-1')}>
                {latest}
            </div>
            {hasRest ? (
                <div
                    data-slot='home-more'
                    className={cn(
                        'flex flex-col gap-px bg-border md:grid md:grid-cols-2 xl:col-start-1 xl:flex [&>:last-child]:flex-1',
                        HOME_REST_ROWS_CLASS,
                        !hasMore && 'max-xl:hidden',
                    )}>
                    {renderNotice?.('max-xl:hidden')}
                    {more}
                </div>
            ) : null}
        </div>
    )
}
