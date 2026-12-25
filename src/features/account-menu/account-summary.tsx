import type { FC, ReactNode } from 'react'
import { UserAvatar } from '@shared/ui/user-avatar'

export type AccountSummaryProps = { name: string; username?: string | null; email: string; avatarUrl: string | null; badge?: ReactNode }

export const AccountSummary: FC<AccountSummaryProps> = ({ name, username, email, avatarUrl, badge }) => (
    <div data-slot='account-summary' className='flex h-14 items-center gap-2.5 px-2'>
        <UserAvatar name={name} avatarUrl={avatarUrl} />
        <div className='flex min-w-0 flex-1 flex-col gap-1'>
            <div className='flex min-w-0 items-baseline justify-between gap-2'>
                <div className='flex min-w-0 items-center gap-1.5'>
                    <span className='min-w-0 truncate text-xs leading-4 font-medium text-foreground'>{name}</span>
                    {badge ? <span className='-my-0.5 flex shrink-0'>{badge}</span> : null}
                </div>
                {username && username !== name ? (
                    <span className='min-w-0 truncate font-mono text-2xs leading-4 text-muted-foreground'>@{username}</span>
                ) : null}
            </div>
            <p className='truncate text-2xs leading-4 text-muted-foreground'>{email}</p>
        </div>
    </div>
)
