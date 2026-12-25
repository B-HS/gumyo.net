import type { FC, ReactNode } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { UserAvatar } from '@shared/ui/user-avatar'

export type AuthorChipProps = { name: string; avatarUrl: string | null; title?: ReactNode; meta?: ReactNode; className?: string }

const AVATAR_SIZE = 24

export const AuthorChip: FC<AuthorChipProps> = ({ name, avatarUrl, title, meta, className }) => (
    <span data-slot='author-chip' className={cn('flex min-w-0 items-center gap-1.5', className)}>
        <UserAvatar name={name} avatarUrl={avatarUrl} size={AVATAR_SIZE} />
        <span className='flex min-w-0 leading-normal *:min-w-0 *:truncate'>{title ?? <span>{name}</span>}</span>
        {meta ? <span className='shrink-0 leading-normal'>{meta}</span> : null}
    </span>
)
