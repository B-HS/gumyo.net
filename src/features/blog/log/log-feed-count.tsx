import type { FC } from 'react'
import { RatioText } from '@shared/ui/ratio-text'

export type LogFeedCountProps = { shownCount: number; totalCount: number }

export const LogFeedCount: FC<LogFeedCountProps> = ({ shownCount, totalCount }) => (
    <span data-slot='log-feed-count' className='flex shrink-0 items-center text-2xs text-muted-foreground'>
        <RatioText value={shownCount} total={totalCount} />
    </span>
)
