import { cookies } from 'next/headers'
import { type FC, type PropsWithChildren, Suspense } from 'react'
import { SIDEBAR_COOKIE_NAME } from '@shared/iidx-rank/constants/site'
import { CheckerViewProvider } from '@shared/iidx-rank/providers/checker-view-provider'
import { isSidebarCollapsed } from '@shared/lib/sidebar-state-cookie'
import { AccountBoundary } from '@widgets/iidx-rank/app-shell/account-boundary'
import { IidxAppShell } from '@widgets/iidx-rank/app-shell/app-shell'
import { SocialSignInErrorNotice } from '@widgets/iidx-rank/app-shell/social-sign-in-error-notice'
import { ViewerIdentityBoundary } from '@widgets/iidx-rank/app-shell/viewer-identity-boundary'

const ShellLayout: FC<PropsWithChildren> = async ({ children }) => {
    const cookieStore = await cookies()

    return (
        <CheckerViewProvider>
            <IidxAppShell account={<AccountBoundary />} defaultCollapsed={isSidebarCollapsed(cookieStore.get(SIDEBAR_COOKIE_NAME)?.value)}>
                {children}
                <Suspense fallback={null}>
                    <SocialSignInErrorNotice />
                </Suspense>
                <Suspense fallback={null}>
                    <ViewerIdentityBoundary />
                </Suspense>
            </IidxAppShell>
        </CheckerViewProvider>
    )
}

export default ShellLayout
