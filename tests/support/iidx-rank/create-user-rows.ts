import { user } from '@shared/iidx-rank/server/db/auth-schema'
import type { IidxDb } from '@shared/iidx-rank/server/db/get-db'

const CREATED_AT = new Date('2026-12-01T00:00:00.000Z')

export const USER_A = '00000000-0000-4000-8000-00000000000a'
export const USER_B = '00000000-0000-4000-8000-00000000000b'

/** Inserts the two users that own the rows of a test. */
export const createUserRows = async (db: IidxDb) => {
    await db.insert(user).values([
        { id: USER_A, name: '홍길동', email: 'a@example.com', createdAt: CREATED_AT, updatedAt: CREATED_AT },
        { id: USER_B, name: '김철수', email: 'b@example.com', createdAt: CREATED_AT, updatedAt: CREATED_AT },
    ])
}
