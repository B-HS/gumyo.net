import { postAuthAdmin } from '@entities/gumyo/user/post-auth-admin'
import { endedSessionApiSchema, userSessionListApiSchema, type UserSessionListQuery } from '@entities/gumyo/user-session/user-session.schema'
import { createPathIdSchema } from '@shared/api/api-envelope'
import { clientFetch, fetchHub } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'

const SESSION_PATH = '/api/admin/sessions'
const SESSION_ID_MAX_LENGTH = 255

const sessionIdSchema = createPathIdSchema(SESSION_ID_MAX_LENGTH)

export const getUserSessionList = async (query: UserSessionListQuery, request = fetchHub) => request(SESSION_PATH, userSessionListApiSchema, query)

export const endSession = async (id: string) =>
    clientFetch(createHubUrl(`${SESSION_PATH}/${encodeURIComponent(sessionIdSchema.parse(id))}`), endedSessionApiSchema, { method: 'DELETE' })

export const endUserSessions = async (userId: string) => postAuthAdmin('revoke-user-sessions', { userId })
