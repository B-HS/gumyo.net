import type { FC } from 'react'
import type { PostAuthor } from '@entities/trip/community/community.type'
import { Link } from '@shared/i18n/navigation'
import { getProfilePathname } from '@shared/lib/profile-pathname'

export type PostAuthorNameProps = { author: Pick<PostAuthor, 'name' | 'username'> }

export const PostAuthorName: FC<PostAuthorNameProps> = ({ author: { name, username } }) =>
    username === null ? (
        <span>{name}</span>
    ) : (
        <Link href={getProfilePathname(username)} className='hover:underline'>
            {name}
        </Link>
    )
