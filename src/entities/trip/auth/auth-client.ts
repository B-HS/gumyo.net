'use client'

import { usernameClient } from 'better-auth/client/plugins'
import { createAuthClient } from 'better-auth/react'

/** The shared client with sign-in by username, which only the auth server of trip has. */
export const authClient = createAuthClient({ plugins: [usernameClient()] })
