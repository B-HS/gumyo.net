import 'server-only'
import { BlockListSchema } from '@entities/iidx-rank/block/block.dto'
import { deleteBlock, insertBlock, readBlockedUserRows, readUserIdByHandle } from '@entities/iidx-rank/block/block.storage'
import { toUserSummary } from '@entities/iidx-rank/profile/user-summary.server'

export type BlockFailureReason = 'USER_NOT_FOUND' | 'SELF_TARGET'

const failure = (reason: BlockFailureReason) => ({ ok: false as const, reason })

export const getBlockList = async (userId: string) => BlockListSchema.parse({ users: (await readBlockedUserRows(userId)).map(toUserSummary) })

const changeBlock = async (userId: string, handle: string, write: typeof insertBlock) => {
    const targetId = await readUserIdByHandle(handle)
    if (targetId === null) return failure('USER_NOT_FOUND')
    if (targetId === userId) return failure('SELF_TARGET')

    await write(userId, targetId)
    return { ok: true as const, list: await getBlockList(userId) }
}

export const blockUser = (userId: string, handle: string) => changeBlock(userId, handle, insertBlock)

export const unblockUser = (userId: string, handle: string) => changeBlock(userId, handle, deleteBlock)
