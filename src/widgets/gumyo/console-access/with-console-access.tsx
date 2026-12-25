import 'server-only'
import type { ReactNode } from 'react'
import { type ConsoleViewer, requireConsoleViewer } from '@entities/gumyo/console-viewer/console-viewer.server'
import { PageFrame } from '@features/app-shell/page-frame'
import { ConsoleForbidden } from '@features/gumyo/console-forbidden/console-forbidden'
import type { ConsoleSection } from '@shared/gumyo/constants/site'
import { findConsoleLocation } from '@shared/gumyo/lib/console-location'
import { type ConsolePermission, hasPermission } from '@shared/gumyo/lib/console-permission'

type ConsoleAccess = { section: ConsoleSection; path: string; permission?: ConsolePermission }
type SearchParams = Record<string, string | string[] | undefined>
type ConsolePageProps<Params> = { params: Promise<Params>; searchParams: Promise<SearchParams> }
type ConsoleRender<Params> = (context: {
    viewer: ConsoleViewer
    can: (permission: ConsolePermission) => boolean
    params: Params
    searchParams: SearchParams
}) => ReactNode | Promise<ReactNode>

/**
 * Builds a console page that checks the session and `permission` before `render` reads any data.
 * Without the permission the page says so inside the shell, because the login screen would send an administrator straight back.
 * @param access - `path` is the route of the page, such as `/admin/users/[userId]`
 */
export const withConsoleAccess = <Params extends object = Record<string, never>>(
    { section, path, permission }: ConsoleAccess,
    render: ConsoleRender<Params>,
) => {
    const ConsoleAccessPage = async ({ params: paramsPromise, searchParams: searchParamsPromise }: ConsolePageProps<Params>) => {
        const [params, searchParams] = await Promise.all([paramsPromise, searchParamsPromise])
        const viewer = await requireConsoleViewer({ section })
        const can = (requested: ConsolePermission) => hasPermission(viewer.permissions, requested)

        if (permission !== undefined && !can(permission))
            return (
                <PageFrame title={findConsoleLocation(section, path)?.tab.label}>
                    <ConsoleForbidden />
                </PageFrame>
            )

        return render({ viewer, can, params, searchParams })
    }

    return ConsoleAccessPage
}
