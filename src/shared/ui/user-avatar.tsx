import type { FC } from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@sharpening/core/components/avatar'
import { cn } from '@sharpening/core/lib/cn'
import { getInitials } from '@shared/lib/get-initials'

export type UserAvatarProps = { name: string; avatarUrl: string | null; size?: 24 | 32 | 40 | 44; className?: string }

const AVATAR_SIZE_CLASS = { 24: 'size-6', 32: 'size-8', 40: 'size-10', 44: 'size-11' } as const
const DEFAULT_SIZE = 32
const SMALLEST_SIZE = 24

export const UserAvatar: FC<UserAvatarProps> = ({ name, avatarUrl, size = DEFAULT_SIZE, className }) => (
    <Avatar data-slot='user-avatar' className={cn(AVATAR_SIZE_CLASS[size], className)}>
        {avatarUrl ? <AvatarImage src={avatarUrl} alt='' /> : null}
        <AvatarFallback aria-hidden='true' className={cn(size === SMALLEST_SIZE && 'text-3xs')}>
            {getInitials(name)}
        </AvatarFallback>
    </Avatar>
)
