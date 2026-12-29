'use client'

import type { FC } from 'react'
import type { SessionUser } from '@entities/auth/session.schema'
import { AskRunsProvider } from '@features/memo/ask/ask-runs-provider'
import { ButtonsProvider } from '@features/memo/automation/buttons-provider'
import { MemoStoreProvider } from '@features/memo/memo-store/memo-store-provider'
import { MemoShell } from '@widgets/memo/memo-app/memo-shell.client'

type MemoAppProps = {
    user: SessionUser
    /** The address that the server has drawn. The service worker shows the same page at every address, so it may not be the one in the browser. */
    renderedAddress: string
    defaultCollapsed: boolean
}

export const MemoApp: FC<MemoAppProps> = ({ user, renderedAddress, defaultCollapsed }) => (
    <MemoStoreProvider key={user.id} userId={user.id}>
        <AskRunsProvider>
            <ButtonsProvider>
                <MemoShell user={user} renderedAddress={renderedAddress} defaultCollapsed={defaultCollapsed} />
            </ButtonsProvider>
        </AskRunsProvider>
    </MemoStoreProvider>
)
