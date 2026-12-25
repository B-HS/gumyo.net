'use client'

import { createAuthClient } from 'better-auth/react'

/**
 * Calls `/api/auth` of the site being visited. The proxy decides which auth server answers, so no address is set here.
 */
export const authClient = createAuthClient()
