import 'server-only'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { readHubSession } from '@entities/auth/session.server'
import { REQUEST_PATH_HEADER } from '@shared/constants/site'
import { CONSOLE_SECTIONS, type ConsoleSection } from '@shared/gumyo/constants/site'
import { hasPermission } from '@shared/gumyo/lib/console-permission'
import { createConsoleLoginHref } from '@shared/gumyo/lib/create-console-login-href'

/**
 * Returns the signed-in user with the permissions and the time zone, or redirects to the login screen of `section`. `admin` also needs `dashboard:read`.
 * A session that could not be read throws instead, so that a short hub failure does not look like signing out.
 * Layouts and pages render in parallel, so both call this before reading data.
 */
export const requireConsoleViewer = async ({ section }: { section: ConsoleSection }) => {
    const session = await readHubSession()
    const isAllowed = session !== null && (section !== 'admin' || hasPermission(session.permissions, 'dashboard:read'))
    if (isAllowed) return session

    const requestHeaders = await headers()
    redirect(createConsoleLoginHref(section, requestHeaders.get(REQUEST_PATH_HEADER) ?? CONSOLE_SECTIONS[section].rootPath))
}

export type ConsoleViewer = Awaited<ReturnType<typeof requireConsoleViewer>>
