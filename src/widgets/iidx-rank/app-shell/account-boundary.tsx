import { readUnchosenHubUser } from '@entities/iidx-rank/account/account.server'
import { readShellViewer } from '@entities/iidx-rank/auth/read-shell-viewer.server'
import { AccountControl } from '@widgets/iidx-rank/app-shell/account-control'

export const AccountBoundary = async () => {
    const viewer = await readShellViewer()

    return <AccountControl initialViewer={viewer} unchosenHubUser={viewer === null ? await readUnchosenHubUser() : null} />
}
