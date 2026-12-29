import { cookies } from 'next/headers'
import { notFound } from 'next/navigation'
import type { FC } from 'react'
import { requireHubUser } from '@entities/auth/require-viewer.server'
import { isAdminRole } from '@shared/lib/is-admin-role'
import { createSearch } from '@shared/lib/search-params'
import { isSidebarCollapsed } from '@shared/lib/sidebar-state-cookie'
import { APP_PATH, SIDEBAR_COOKIE_NAME } from '@shared/memo/constants/site'
import { parseMemoRoute } from '@shared/memo/lib/memo-route'
import { MemoApp } from '@widgets/memo/memo-app/memo-app.client'
import { ClosedNotice } from '@widgets/memo/notice/closed-notice.client'
import { PublicFrame } from '@widgets/memo/public-frame/public-frame.client'

type AppPageProps = { params: Promise<{ path?: string[] }>; searchParams: Promise<Record<string, string | string[] | undefined>> }

/** Every address of the app is this page. The browser reads the address and shows the memos that it keeps, so the server reads none. */
const AppPage: FC<AppPageProps> = async ({ params, searchParams }) => {
    const [{ path = [] }, query, cookieStore] = await Promise.all([params, searchParams, cookies()])
    const pathname = [APP_PATH, ...path].join('/')
    if (parseMemoRoute(pathname, new URLSearchParams()) === null) notFound()

    const search = createSearch(Object.fromEntries(Object.entries(query).map(([name, value]) => [name, Array.isArray(value) ? value[0] : value])))
    const user = await requireHubUser({ nextPath: `${pathname}${search}` })
    if (!isAdminRole(user.role))
        return (
            <PublicFrame>
                <ClosedNotice />
            </PublicFrame>
        )

    return (
        <MemoApp
            user={user}
            renderedAddress={`${pathname}${search}`}
            defaultCollapsed={isSidebarCollapsed(cookieStore.get(SIDEBAR_COOKIE_NAME)?.value)}
        />
    )
}

export default AppPage
