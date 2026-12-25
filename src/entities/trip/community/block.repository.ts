import 'server-only'
import { and, desc, eq } from 'drizzle-orm'
import type { PostAuthor } from '@entities/trip/community/community.type'
import { getDb } from '@shared/trip/server/db/client'
import { readForRender } from '@shared/trip/server/db/read-for-render'
import { user } from '@shared/trip/server/db/schema/auth'
import { tripUserBlock } from '@shared/trip/server/db/schema/community'

export const findBlockedIdsForUser = async (blockerId: string) => {
    const rows = await readForRender(() =>
        getDb().select({ blockedId: tripUserBlock.blockedId }).from(tripUserBlock).where(eq(tripUserBlock.blockerId, blockerId)),
    )

    return rows.map(({ blockedId }) => blockedId)
}

/** Lists the users that someone blocked, newest block first. */
export const findBlockedUsersForUser = (blockerId: string): Promise<PostAuthor[]> =>
    readForRender(() =>
        getDb()
            .select({ id: user.id, name: user.name, username: user.username, image: user.image })
            .from(tripUserBlock)
            .innerJoin(user, eq(tripUserBlock.blockedId, user.id))
            .where(eq(tripUserBlock.blockerId, blockerId))
            .orderBy(desc(tripUserBlock.createdAt)),
    )

export const blockUser = async (blockerId: string, blockedId: string) => {
    await getDb().insert(tripUserBlock).values({ blockerId, blockedId }).onDuplicateKeyUpdate({ set: { blockedId } })

    return { blockerId, blockedId }
}

export const unblockUser = async (blockerId: string, blockedId: string) => {
    await getDb()
        .delete(tripUserBlock)
        .where(and(eq(tripUserBlock.blockerId, blockerId), eq(tripUserBlock.blockedId, blockedId)))

    return { blockerId, blockedId }
}
