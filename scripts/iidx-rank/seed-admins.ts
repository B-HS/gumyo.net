import { and, eq, inArray, ne } from 'drizzle-orm'
import { USER_ROLE } from '@shared/constants/auth'
import { user } from '@shared/iidx-rank/server/db/auth-schema'
import { getDb, type IidxDb } from '@shared/iidx-rank/server/db/get-db'
import { getEnv } from '@shared/iidx-rank/server/env'

export const seedAdmins = async (db: IidxDb, emails: readonly string[]) => {
    if (emails.length === 0) return { promotedCount: 0, unverifiedCount: 0 }
    const isListedMember = and(inArray(user.email, [...emails]), ne(user.role, USER_ROLE.ADMIN))
    const { rowsAffected } = await db
        .update(user)
        .set({ role: USER_ROLE.ADMIN })
        .where(and(isListedMember, eq(user.emailVerified, true)))
    const unverifiedCount = await db.$count(user, and(isListedMember, eq(user.emailVerified, false)))
    return { promotedCount: rowsAffected, unverifiedCount }
}

if (import.meta.main) {
    const { ADMIN_BOOTSTRAP_EMAILS } = getEnv()
    const db = getDb()
    try {
        const { promotedCount, unverifiedCount } = await seedAdmins(db, ADMIN_BOOTSTRAP_EMAILS)
        process.stdout.write(`새로 관리자로 지정한 계정: ${promotedCount}개, 이메일이 확인되지 않아 건너뛴 계정: ${unverifiedCount}개\n`)
    } finally {
        db.$client.close()
    }
}
