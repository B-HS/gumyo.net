import type { FC, ReactNode } from 'react'
import { AttachmentImages } from '@features/attachment-images/attachment-images'
import type { LogEntry } from '@features/blog/log/log-entry.type'
import { createLogEntryId } from '@shared/blog/constants/log-path'
import { Timestamp } from '@shared/ui/timestamp'
import { UserIdentity } from '@shared/ui/user-identity'

export type LogEntryRowProps = { entry: LogEntry; action?: ReactNode }

export const LogEntryRow: FC<LogEntryRowProps> = ({ entry, action }) => (
    <li id={createLogEntryId(entry.id)} data-slot='log-entry' className='flex flex-col border-b border-border last:flex-1 xl:flex-row'>
        <header className='px-3.5 pt-3.5 xl:w-rail xl:shrink-0 xl:border-e xl:border-border xl:pb-3.5'>
            <div className='flex h-8 items-center justify-between gap-3'>
                <UserIdentity name={entry.authorName} avatarUrl={entry.avatarUrl} description={<Timestamp value={entry.createdAt} />} />
                {action}
            </div>
        </header>
        <div className='flex min-w-0 flex-1 flex-col gap-3 px-3.5 pt-3 pb-3.5 xl:pt-3.5'>
            <p className='min-w-0 text-sm leading-relaxed wrap-anywhere whitespace-pre-wrap text-foreground'>{entry.body}</p>
            {entry.images.length > 0 ? (
                <AttachmentImages label='첨부 이미지' images={entry.images} openLabel='{name} 크게 보기' fallbackLabel='불러오지 못했습니다' />
            ) : null}
        </div>
    </li>
)
