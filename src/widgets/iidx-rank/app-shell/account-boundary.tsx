import { readShellViewer } from '@entities/iidx-rank/auth/read-shell-viewer.server'
import { AccountControl } from '@widgets/iidx-rank/app-shell/account-control'

export const AccountBoundary = async () => <AccountControl initialViewer={await readShellViewer()} />
