import { authClient } from '@entities/auth/auth-client'
import { toNetworkError } from '@shared/api/api-error'
import { toAuthApiError } from '@shared/gumyo/lib/to-auth-api-error'

type AuthAdminPath = 'set-role' | 'ban-user' | 'unban-user' | 'revoke-user-sessions'

const send = async (path: AuthAdminPath, body: Readonly<Record<string, unknown>>) => {
    try {
        return await authClient.$fetch(`/admin/${path}`, { method: 'POST', body })
    } catch (error) {
        throw toNetworkError(error)
    }
}

/** Calls the user administration of the auth server. Its errors have no envelope, so `clientFetch` would lose codes such as `LAST_ADMIN`. */
export const postAuthAdmin = async (path: AuthAdminPath, body: Readonly<Record<string, unknown>>) => {
    const { error } = await send(path, body)
    if (error) throw toAuthApiError(error)
}
