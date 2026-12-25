import { readShellViewer } from '@entities/iidx-rank/auth/read-shell-viewer.server'
import { ViewerIdentitySync } from '@widgets/iidx-rank/app-shell/viewer-identity-sync'

export const ViewerIdentityBoundary = async () => {
    const viewer = await readShellViewer()

    return <ViewerIdentitySync initialUserId={viewer && viewer.id} />
}
