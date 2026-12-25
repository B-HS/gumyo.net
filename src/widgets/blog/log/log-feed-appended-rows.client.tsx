'use client'

import { type FC, use } from 'react'
import { LogEntryRow } from '@features/blog/log/log-entry-row'
import { LogFeedContext } from '@features/blog/log/log-feed-context.client'
import { LogEntryDelete } from '@widgets/blog/log/log-entry-delete.client'

export const LogFeedAppendedRows: FC = () => {
    const { appendedEntries } = use(LogFeedContext)

    return appendedEntries.map((entry) => <LogEntryRow key={entry.id} entry={entry} action={<LogEntryDelete entryId={entry.id} />} />)
}
