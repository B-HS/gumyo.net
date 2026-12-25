import * as schema from '@shared/luck/server/db/schema'
import { getLuckEnv } from '@shared/luck/server/env'
import { createLibsqlDb } from '@shared/server/db/create-libsql-db'

type LuckDbOptions = { url: string; authToken?: string }

export const createLuckDb = (options: LuckDbOptions) => createLibsqlDb({ schema, ...options })

export type LuckDb = ReturnType<typeof createLuckDb>

let db: LuckDb | null = null

export const getLuckDb = () => {
    const { TURSO_DATABASE_URL, TURSO_AUTH_TOKEN } = getLuckEnv()
    db ??= createLuckDb({ url: TURSO_DATABASE_URL, authToken: TURSO_AUTH_TOKEN })
    return db
}
