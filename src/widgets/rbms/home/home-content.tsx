import 'server-only'
import { connection } from 'next/server'
import { getSession } from '@entities/rbms/auth/session.server'
import { GuestHome } from '@widgets/rbms/home/guest-home'
import { MemberHome } from '@widgets/rbms/home/member-home'

/** The dashboard of a player, or the public home for anyone else: a visitor, a user without a game account, and one whose session cannot be read. */
export const HomeContent = async () => {
    await connection()
    const user = (await getSession())?.user

    return user?.loginId ? <MemberHome userId={user.id} loginId={user.loginId} /> : <GuestHome />
}
