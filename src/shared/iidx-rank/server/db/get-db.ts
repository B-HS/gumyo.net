import { boardComment, boardPost } from '@shared/iidx-rank/server/db/board-schema'
import { account, session, user, verification } from '@shared/iidx-rank/server/db/auth-schema'
import { catalogCharts, catalogSource } from '@shared/iidx-rank/server/db/catalog-schema'
import { userRecord, userRecordHistory, userRecordRevision } from '@shared/iidx-rank/server/db/checker-schema'
import { eamusementImport } from '@shared/iidx-rank/server/db/eamusement-schema'
import { uploadedFile } from '@shared/iidx-rank/server/db/file-schema'
import { userDisplayPreference } from '@shared/iidx-rank/server/db/preferences-schema'
import { userBlock, userFollow, userProfile } from '@shared/iidx-rank/server/db/profile-schema'
import { getDatabaseEnv } from '@shared/iidx-rank/server/env'
import { createLibsqlDb } from '@shared/server/db/create-libsql-db'

const schema = {
    user,
    session,
    account,
    verification,
    userRecord,
    userRecordRevision,
    userRecordHistory,
    eamusementImport,
    userDisplayPreference,
    userProfile,
    userFollow,
    userBlock,
    boardPost,
    boardComment,
    uploadedFile,
    catalogCharts,
    catalogSource,
}

type IidxDbOptions = { url: string; authToken?: string }

export const createIidxDb = (options: IidxDbOptions) => createLibsqlDb({ schema, ...options })

export type IidxDb = ReturnType<typeof createIidxDb>

let db: IidxDb | null = null

export const getDb = () => {
    if (db !== null) return db

    const { DATABASE_URL, TURSO_AUTH_TOKEN } = getDatabaseEnv()
    db = createIidxDb({ url: DATABASE_URL, authToken: TURSO_AUTH_TOKEN })
    return db
}
