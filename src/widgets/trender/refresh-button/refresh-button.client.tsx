'use client'

import { useRouter } from 'next/navigation'
import type { FC } from 'react'
import { useViewer } from '@entities/auth/session.query'
import { refreshTrender } from '@entities/trender/trender.action'
import { RevalidateButton } from '@features/trender/revalidate-button/revalidate-button'
import { runServerAction, unwrapActionResult } from '@shared/api/action-result'

export type RefreshButtonProps = { target: Parameters<typeof refreshTrender>[0] }

/** Reads the data of the screen again from the hub. Only signed-in visitors see it, because the action refuses the others. */
export const RefreshButton: FC<RefreshButtonProps> = ({ target }) => {
    const { user } = useViewer()
    const router = useRouter()

    const handleRefresh = async () => {
        unwrapActionResult(await runServerAction(() => refreshTrender(target)))
        router.refresh()
    }

    return user ? <RevalidateButton onRefresh={handleRefresh} /> : null
}
