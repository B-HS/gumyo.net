import type { FC, PropsWithChildren } from 'react'
import { getServerSession } from '@entities/trip/auth/session.server'
import { isAiCapabilityEnabled } from '@shared/trip/server/ai-capabilities'
import { PublicShell } from '@widgets/trip/app-shell/public-shell'
import { TripAppFrame } from '@widgets/trip/app-shell/trip-app-frame'

const ShellLayout: FC<PropsWithChildren> = async ({ children }) => {
    const session = await getServerSession()
    if (session === null) return <PublicShell>{children}</PublicShell>

    const { id, name, email, username, image, role } = session.user

    return (
        <TripAppFrame user={{ id, name, email, username, image, role }} isAiEnabled={isAiCapabilityEnabled()}>
            {children}
        </TripAppFrame>
    )
}

export default ShellLayout
