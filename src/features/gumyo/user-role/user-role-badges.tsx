import type { FC } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { USER_ROLE_LABEL } from '@features/gumyo/user-role/user-role.constant'

type UserRoleBadgesProps = { role: string | null | undefined }

const ROLE_SEPARATOR = ','

const LABEL_BY_ROLE = new Map<string, string>(Object.entries(USER_ROLE_LABEL))

/** One badge for each role of a user. The hub sends several roles as one text separated by commas. */
export const UserRoleBadges: FC<UserRoleBadgesProps> = ({ role }) => {
    const roles = new Set((role ?? '').split(ROLE_SEPARATOR).map((name) => name.trim()))

    return (
        <span data-slot='user-role-badges' className='flex shrink-0 items-center gap-1'>
            {[...roles]
                .filter((name) => name !== '')
                .map((name) => (
                    <Badge key={name} variant='outline'>
                        {LABEL_BY_ROLE.get(name) ?? name}
                    </Badge>
                ))}
        </span>
    )
}
