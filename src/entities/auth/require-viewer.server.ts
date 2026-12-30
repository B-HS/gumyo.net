import 'server-only'
import { notFound, redirect } from 'next/navigation'
import { readHubSession } from '@entities/auth/session.server'
import { isAdminRole } from '@shared/lib/is-admin-role'
import { createLoginHref } from '@shared/lib/login-path'

type HubUserOptions = { nextPath: string; loginPath?: string }

/**
 * Returns the signed-in hub user or redirects to the login page. A session that the hub could not read ends on the error page instead, because the visitor may well be signed in.
 * Layouts and pages render in parallel, so every page and layout that reads private data calls this before fetching.
 * @param options - `nextPath` is the public path with its query to return to after signing in
 */
export const requireHubUser = async ({ nextPath, loginPath }: HubUserOptions) => {
    const session = await readHubSession()
    if (session === null) redirect(createLoginHref(nextPath, { loginPath }))

    return session.user
}

/**
 * Returns the signed-in hub administrator or ends the request with 404, also for visitors who are signed out. A session that could not be read ends on the error page.
 * Call it in every page and layout that reads admin data, before fetching.
 */
export const requireHubAdmin = async () => {
    const session = await readHubSession()
    if (session === null || !isAdminRole(session.user.role)) notFound()

    return session.user
}
