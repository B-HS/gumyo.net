import type { FC, PropsWithChildren } from 'react'
import { getServerSession } from '@entities/trip/auth/session.server'
import { getTripCapabilities } from '@entities/trip/capabilities/capabilities.server'
import { PublicShell } from '@widgets/trip/app-shell/public-shell'
import { TripAppFrame } from '@widgets/trip/app-shell/trip-app-frame'

const ShellLayout: FC<PropsWithChildren> = async ({ children }) => {
    const session = await getServerSession()
    if (session === null) return <PublicShell>{children}</PublicShell>

    const { ai: isAiEnabled } = await getTripCapabilities()

    return (
        <TripAppFrame user={session.user} isAiEnabled={isAiEnabled}>
            {children}
        </TripAppFrame>
    )
}

export default ShellLayout
