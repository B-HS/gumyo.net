import type { FC } from 'react'
import { Typography } from '@sharpening/core/components/typography'
import { cn } from '@sharpening/core/lib/cn'
import { LOG_AVATAR_SRC } from '@shared/blog/constants/owner'
import { UserIdentity } from '@shared/ui/user-identity'

export type LogProfileIdentityProps = { name: string; bio: string; className?: string }

const KANA_PATTERN = /[\p{Script=Hiragana}\p{Script=Katakana}]/u
const AVATAR_SIZE = 40

export const LogProfileIdentity: FC<LogProfileIdentityProps> = ({ name, bio, className }) => (
    <UserIdentity
        name={name}
        avatarUrl={LOG_AVATAR_SRC}
        size={AVATAR_SIZE}
        title={<h2 className='text-sm leading-5'>{name}</h2>}
        description={
            bio ? (
                <Typography variant='body' lang={KANA_PATTERN.test(bio) ? 'ja' : undefined} className='text-muted-foreground'>
                    {bio}
                </Typography>
            ) : null
        }
        className={cn('px-3.5 py-2.5', className)}
    />
)
