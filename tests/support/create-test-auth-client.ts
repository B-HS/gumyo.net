import { createAuthClient } from 'better-auth/react'

type Respond = (path: string, body: unknown) => Promise<Response>

export const createTestAuthClient = (respond: Respond) =>
    createAuthClient({
        fetchOptions: {
            customFetchImpl: async (input: string | URL | Request, init?: RequestInit) =>
                respond(new URL(String(input)).pathname, typeof init?.body === 'string' ? JSON.parse(init.body) : null),
        },
    })
