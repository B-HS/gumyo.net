import { and, count, eq, inArray, like, ne, or, sql } from 'drizzle-orm'
import { z } from 'zod'
import { FILE_URL_PREFIX, getFileUrl } from '@entities/iidx-rank/file/file.dto'
import { toLoggableError } from '@shared/api/api-error'
import { account, session, user, verification } from '@shared/iidx-rank/server/db/auth-schema'
import { boardComment, boardPost } from '@shared/iidx-rank/server/db/board-schema'
import { userRecord, userRecordHistory, userRecordRevision } from '@shared/iidx-rank/server/db/checker-schema'
import { eamusementImport } from '@shared/iidx-rank/server/db/eamusement-schema'
import { uploadedFile } from '@shared/iidx-rank/server/db/file-schema'
import { getDb, type IidxDb } from '@shared/iidx-rank/server/db/get-db'
import { userDisplayPreference } from '@shared/iidx-rank/server/db/preferences-schema'
import { userBlock, userFollow, userProfile } from '@shared/iidx-rank/server/db/profile-schema'
import { getIidxStorage } from '@shared/iidx-rank/server/storage'
import type { ObjectStorage } from '@shared/server/object-storage'

type Account = { id: string; email: string }
type FileStorage = Pick<ObjectStorage, 'delete'> | null

const OperationSchema = z.enum(['audit', 'delete'])

const findAccount = async (db: IidxDb, email: string) => {
    const [row] = await db.select({ id: user.id, email: user.email }).from(user).where(eq(user.email, email))
    return row ?? null
}

const findKeysUsedByOthers = async (db: IidxDb, userId: string, keys: readonly string[]) => {
    if (keys.length === 0) return []

    const posts = await db
        .select({ content: boardPost.content })
        .from(boardPost)
        .where(and(ne(boardPost.authorId, userId), like(boardPost.content, `%${FILE_URL_PREFIX}%`)))
    return keys.filter((key) => posts.some(({ content }) => content.includes(getFileUrl(key))))
}

/** Counts what a delete would remove and keep. It writes nothing. */
export const auditUser = async (db: IidxDb, { id }: Account) => {
    const [records, authAccounts, sessions, files] = await Promise.all([
        db.select({ total: count() }).from(userRecord).where(eq(userRecord.userId, id)),
        db.select({ total: count() }).from(account).where(eq(account.userId, id)),
        db.select({ total: count() }).from(session).where(eq(session.userId, id)),
        db.select({ key: uploadedFile.key }).from(uploadedFile).where(eq(uploadedFile.ownerId, id)),
    ])
    const usedKeys = await findKeysUsedByOthers(
        db,
        id,
        files.map(({ key }) => key),
    )

    return {
        records: records[0]?.total ?? 0,
        authAccounts: authAccounts[0]?.total ?? 0,
        sessions: sessions[0]?.total ?? 0,
        filesToDelete: files.length - usedKeys.length,
        filesToKeep: usedKeys.length,
    }
}

const deleteUserRows = (db: IidxDb, { id, email }: Account) =>
    db.transaction(async (transaction) => {
        const ownPostIds = transaction.select({ id: boardPost.id }).from(boardPost).where(eq(boardPost.authorId, id))
        const commentedPostIds = transaction.select({ id: boardComment.postId }).from(boardComment).where(eq(boardComment.authorId, id))

        await transaction
            .update(boardPost)
            .set({
                commentCount: sql`(SELECT count(*) FROM ${boardComment} WHERE ${boardComment.postId} = ${boardPost.id} AND ${boardComment.authorId} <> ${id})`,
            })
            .where(inArray(boardPost.id, commentedPostIds))
        await transaction.delete(boardComment).where(or(eq(boardComment.authorId, id), inArray(boardComment.postId, ownPostIds)))
        await transaction.delete(boardPost).where(eq(boardPost.authorId, id))
        const files = await transaction.delete(uploadedFile).where(eq(uploadedFile.ownerId, id)).returning({ key: uploadedFile.key })
        await transaction.delete(userFollow).where(or(eq(userFollow.followerId, id), eq(userFollow.followeeId, id)))
        await transaction.delete(userBlock).where(or(eq(userBlock.blockerId, id), eq(userBlock.blockedId, id)))
        await transaction.delete(userProfile).where(eq(userProfile.userId, id))
        await transaction.delete(session).where(eq(session.userId, id))
        await transaction.delete(account).where(eq(account.userId, id))
        await transaction.delete(userRecordHistory).where(eq(userRecordHistory.userId, id))
        await transaction.delete(eamusementImport).where(eq(eamusementImport.userId, id))
        await transaction.delete(userRecord).where(eq(userRecord.userId, id))
        await transaction.delete(userDisplayPreference).where(eq(userDisplayPreference.userId, id))
        await transaction.delete(userRecordRevision).where(eq(userRecordRevision.userId, id))
        await transaction.delete(verification).where(eq(verification.identifier, email))
        await transaction.delete(user).where(eq(user.id, id))
        return files.map(({ key }) => key)
    })

const tryDeleteFile = async (storage: FileStorage, key: string) => {
    try {
        await storage?.delete(key)
        return storage !== null
    } catch {
        return false
    }
}

const deleteUnusedFiles = async (db: IidxDb, storage: FileStorage, userId: string, keys: readonly string[]) => {
    try {
        const keptKeys = await findKeysUsedByOthers(db, userId, keys)
        const failedKeys: string[] = []
        for (const key of keys.filter((candidate) => !keptKeys.includes(candidate))) {
            if (!(await tryDeleteFile(storage, key))) failedKeys.push(key)
        }
        return { deletedFiles: keys.length - keptKeys.length - failedKeys.length, keptKeys, failedKeys }
    } catch (error) {
        console.error('남은 글을 읽지 못해 파일을 지우지 않았다', toLoggableError(error))
        return { deletedFiles: 0, keptKeys: [], failedKeys: [...keys] }
    }
}

/**
 * Deletes every row of the user, then the stored files that no remaining post shows. A deleted file cannot be restored.
 * @param storage - `null` when the storage is not configured. Every unused key is returned in `failedKeys` then.
 */
export const deleteUser = async (db: IidxDb, storage: FileStorage, target: Account) =>
    deleteUnusedFiles(db, storage, target.id, await deleteUserRows(db, target))

const run = async (db: IidxDb, email: string, operation: z.infer<typeof OperationSchema>) => {
    const storage = getIidxStorage()
    const target = await findAccount(db, email)
    if (target === null) {
        console.info(JSON.stringify({ matches: 0 }))
        return
    }

    console.info(JSON.stringify({ operation, matches: 1, ...(await auditUser(db, target)) }))
    if (operation === 'audit') return

    const result = await deleteUser(db, storage, target)
    console.info(JSON.stringify(result))
    if (result.failedKeys.length > 0) process.exitCode = 1
}

if (import.meta.main) {
    const email = z.email().parse(Bun.argv[2])
    const operation = OperationSchema.default('audit').parse(Bun.argv[3])
    const db = getDb()
    try {
        await run(db, email, operation)
    } catch (error) {
        console.error('계정 정리에 실패했다', toLoggableError(error))
        process.exitCode = 1
    } finally {
        db.$client.close()
    }
}
