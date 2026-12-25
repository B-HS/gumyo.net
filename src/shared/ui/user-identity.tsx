import type { FC, ReactNode } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { UserAvatar, type UserAvatarProps } from '@shared/ui/user-avatar'

export type UserIdentityProps = {
    name: string
    avatarUrl: string | null
    title?: ReactNode
    badge?: ReactNode
    description?: ReactNode
    size?: UserAvatarProps['size']
    className?: string
}

export const UserIdentity: FC<UserIdentityProps> = ({ name, avatarUrl, title, badge, description, size, className }) => (
    <div data-slot='user-identity' className={cn('flex min-w-0 items-center gap-3', className)}>
        <UserAvatar name={name} avatarUrl={avatarUrl} size={size} />
        <div className='flex min-w-0 flex-1 flex-col'>
            <div className='flex min-w-0 items-center gap-1.5 text-xs leading-tight font-semibold text-foreground'>
                <div className='flex min-w-0 *:min-w-0 *:truncate'>{title ?? <span>{name}</span>}</div>
                {badge ? <span className='-my-px flex shrink-0 items-center font-normal'>{badge}</span> : null}
            </div>
            {description ? <div className='min-w-0 text-2xs leading-tight text-muted-foreground'>{description}</div> : null}
        </div>
    </div>
)
