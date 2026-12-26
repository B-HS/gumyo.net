import 'server-only'
import { ACCOUNT_API_PATH } from '@entities/rbms/account/account.query-options'
import { accountConnectionSchema } from '@entities/rbms/account/account.schema'
import { readSession } from '@entities/rbms/auth/session.server'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { fetchRbmsAsViewer } from '@shared/rbms/api/rbms-server-request'

/** Reads who is signed in and which game account they play with, or `null` for a visitor who is signed out. It throws when the hub cannot be read. */
export const readConnection = async () => {
    const session = await readSession()
    if (session === null) return null

    const connection = await fetchRbmsAsViewer(ACCOUNT_API_PATH, createApiDataSchema(accountConnectionSchema))
    return { userId: session.user.id, ...connection }
}
