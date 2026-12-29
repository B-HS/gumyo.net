'use client'

import type { FC } from 'react'
import type { SessionUser } from '@entities/auth/session.schema'
import { MemoStoreProvider } from '@features/memo/memo-store/memo-store-provider'
import { MemoShell } from '@widgets/memo/memo-app/memo-shell.client'

type MemoAppProps = { user: SessionUser; defaultCollapsed: boolean }

export const MemoApp: FC<MemoAppProps> = ({ user, defaultCollapsed }) => (
    <MemoStoreProvider key={user.id} userId={user.id}>
        <MemoShell user={user} defaultCollapsed={defaultCollapsed} />
    </MemoStoreProvider>
)
