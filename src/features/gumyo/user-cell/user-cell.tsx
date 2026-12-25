import Link from 'next/link'
import type { FC } from 'react'

export type UserCellProps = { userId: string | null; email: string | null; canOpenUsers: boolean }

const TEXT_CLASS_NAME = 'block max-w-56 truncate leading-normal'

/** Email of the owner of a record. The hub sends `null` to those who may not see it, and the cell stays empty. */
export const UserCell: FC<UserCellProps> = ({ userId, email, canOpenUsers }) => {
    if (email === null) return null

    if (!canOpenUsers || userId === null)
        return (
            <span title={email} className={TEXT_CLASS_NAME}>
                {email}
            </span>
        )

    return (
        <Link
            href={`/admin/users/${encodeURIComponent(userId)}`}
            title={email}
            prefetch={false}
            className={`${TEXT_CLASS_NAME} underline-offset-4 hover:underline`}>
            {email}
        </Link>
    )
}
