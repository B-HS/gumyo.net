import type { FC } from 'react'
import { isBanActive } from '@entities/gumyo/user/is-ban-active'
import type { User } from '@entities/gumyo/user/user.schema'
import { StatusBadge } from '@features/gumyo/status-badge/status-badge'
import { Timestamp } from '@shared/ui/timestamp'

export type UserStatusProps = {
    user: Pick<User, 'banned' | 'banExpires'>
    /** Milliseconds, such as `dataUpdatedAt` of the query. */
    now: number
    /** Reaches the end date of a ban. */
    expiryClassName?: string
}

export const UserStatus: FC<UserStatusProps> = ({ user, now, expiryClassName }) => {
    if (!isBanActive(user, now)) return <StatusBadge tone='success' label='정상' />

    return (
        <span className='inline-flex items-center gap-2 whitespace-nowrap'>
            <StatusBadge tone='danger' label='차단' />
            {user.banExpires === null ? null : (
                <span className={expiryClassName}>
                    <Timestamp value={user.banExpires} format='date' titlePrefix='만료' />
                    <span className='text-2xs text-muted-foreground'>까지</span>
                </span>
            )}
        </span>
    )
}
