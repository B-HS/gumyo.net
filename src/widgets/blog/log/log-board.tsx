import type { FC } from 'react'
import type { MessageTimeline } from '@entities/blog-message/blog-message.schema'
import { LogEntryRow } from '@features/blog/log/log-entry-row'
import { LogFeedEnd } from '@features/blog/log/log-feed-end.client'
import { toLogEntry } from '@features/blog/log/to-log-entry'
import { LogComposer } from '@widgets/blog/log/log-composer.client'
import { LogEmptyNotice } from '@widgets/blog/log/log-empty-notice.client'
import { LogEntryDelete } from '@widgets/blog/log/log-entry-delete.client'
import { LogFeedAppendedRows } from '@widgets/blog/log/log-feed-appended-rows.client'
import { LogFeedProvider } from '@widgets/blog/log/log-feed-provider.client'

export type LogBoardProps = { timeline: MessageTimeline }

export const LogBoard: FC<LogBoardProps> = ({ timeline: { content, nextCursor, totalElements } }) => {
    const entries = content.map(toLogEntry)

    return (
        <LogFeedProvider
            serverEntryIds={entries.map(({ id }) => id)}
            serverOldestCreatedAt={entries.at(-1)?.createdAt ?? null}
            serverNextCursor={nextCursor}
            total={totalElements}>
            <div data-slot='log-board' className='flex min-w-0 flex-1 flex-col'>
                <LogComposer />
                {entries.length === 0 ? (
                    <LogEmptyNotice />
                ) : (
                    <>
                        <ul aria-label='로그 목록' className='flex flex-1 flex-col bg-card'>
                            {entries.map((entry) => (
                                <LogEntryRow key={entry.id} entry={entry} action={<LogEntryDelete entryId={entry.id} />} />
                            ))}
                            <LogFeedAppendedRows />
                        </ul>
                        <LogFeedEnd />
                    </>
                )}
            </div>
        </LogFeedProvider>
    )
}
