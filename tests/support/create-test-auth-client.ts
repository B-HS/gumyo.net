import { usernameClient } from 'better-auth/client/plugins'
import { createAuthClient } from 'better-auth/react'

type Respond = (path: string, body: unknown) => Promise<Response>

const createFetchOptions = (respond: Respond) => ({
    customFetchImpl: async (input: string | URL | Request, init?: RequestInit) =>
        respond(new URL(String(input)).pathname, typeof init?.body === 'string' ? JSON.parse(init.body) : null),
})

export const createTestAuthClient = (respond: Respond) => createAuthClient({ fetchOptions: createFetchOptions(respond) })

export const createTestUsernameAuthClient = (respond: Respond) =>
    createAuthClient({ fetchOptions: createFetchOptions(respond), plugins: [usernameClient()] })
