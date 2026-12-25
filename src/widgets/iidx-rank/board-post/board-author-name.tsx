import type { FC } from 'react'
import type { Author } from '@entities/iidx-rank/board/board.dto'
import { Link } from '@shared/i18n/navigation'
import { getProfilePathname } from '@shared/lib/profile-pathname'

export type BoardAuthorNameProps = { author: Pick<Author, 'name' | 'handle' | 'isPublic'> }

export const BoardAuthorName: FC<BoardAuthorNameProps> = ({ author: { name, handle, isPublic } }) =>
    isPublic ? (
        <Link href={getProfilePathname(handle)} className='hover:underline'>
            {name}
        </Link>
    ) : (
        <span>{name}</span>
    )
