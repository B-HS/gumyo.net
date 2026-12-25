import type { FC } from 'react'
import { MESSAGE_PAGE_SIZE } from '@entities/blog-message/blog-message.constant'
import type { MessagePage } from '@entities/blog-message/blog-message.schema'
import { LogEntryRow } from '@features/blog/log/log-entry-row'
import { LogFeedCount } from '@features/blog/log/log-feed-count'
import { LogFeedEndMarker } from '@features/blog/log/log-feed-end-marker'
import { LOG_END_LABEL } from '@features/blog/log/log-feed.constant'
import { toLogEntry } from '@features/blog/log/to-log-entry'
import { createLogPagePath } from '@shared/blog/constants/log-path'
import { PageNav, type PageNavLabels } from '@shared/ui/page-nav'
import { LogEntryDelete } from '@widgets/blog/log/log-entry-delete.client'

export type LogPageBoardProps = { page: MessagePage; pageNumber: number }

const LABELS = {
    nav: '로그 쪽 이동',
    previous: '이전 쪽',
    previousShort: '이전',
    next: '다음 쪽',
    nextShort: '다음',
    nextDisabled: '다음 쪽 없음',
    page: '{page}쪽',
    unit: '쪽',
} as const satisfies PageNavLabels

/** Logs of one page after the first. It is drawn right inside `SiteMain`, which keeps the bar at its end 40px high. */
export const LogPageBoard: FC<LogPageBoardProps> = ({ page: { content, totalPages, totalElements }, pageNumber }) => {
    const entries = content.map(toLogEntry)
    const oldestCreatedAt = entries.at(-1)?.createdAt
    const emptiedPagePath = entries.length === 1 ? createLogPagePath(pageNumber - 1) : undefined

    return (
        <>
            <ul aria-label='로그 목록' className='flex flex-1 flex-col bg-card [&>:last-child]:border-b-0'>
                {entries.map((entry) => (
                    <LogEntryRow key={entry.id} entry={entry} action={<LogEntryDelete entryId={entry.id} emptiedPagePath={emptiedPagePath} />} />
                ))}
            </ul>
            <PageNav
                page={pageNumber}
                totalPages={totalPages}
                labels={LABELS}
                getHref={createLogPagePath}
                leading={
                    <>
                        <LogFeedCount shownCount={(pageNumber - 1) * MESSAGE_PAGE_SIZE + entries.length} totalCount={totalElements} />
                        {pageNumber >= totalPages && oldestCreatedAt ? (
                            <p data-slot='log-page-end' className='flex min-w-0 items-center gap-1.5 text-2xs text-muted-foreground'>
                                <span className='truncate'>{LOG_END_LABEL.COMPACT}</span>
                                <LogFeedEndMarker oldestCreatedAt={oldestCreatedAt} />
                            </p>
                        ) : null}
                    </>
                }
            />
        </>
    )
}
