import type { FC, PropsWithChildren } from 'react'
import { PublicShell } from '@widgets/trip/app-shell/public-shell'

const PublicLayout: FC<PropsWithChildren> = ({ children }) => <PublicShell>{children}</PublicShell>

export default PublicLayout
