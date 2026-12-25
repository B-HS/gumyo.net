'use client'

import type { FC } from 'react'
import { useEndUserSessions } from '@entities/gumyo/user-session/user-session.query'
import type { User } from '@entities/gumyo/user/user.schema'
import { BarButton } from '@shared/ui/bar-button'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'

type UserSessionEndProps = {
    user: Pick<User, 'id' | 'email'>
    isSelf: boolean
    /** Number of devices that are signed in, `undefined` until it is known. */
    activeCount: number | undefined
}

export const UserSessionEnd: FC<UserSessionEndProps> = ({ user, isSelf, activeCount }) => {
    const { mutateAsync: endUserSessions } = useEndUserSessions()

    const handleConfirm = async () => {
        try {
            await endUserSessions(user.id)
            return true
        } catch {
            return false
        }
    }

    return (
        <ConfirmDialog
            trigger={<BarButton label='모두 끊기' disabled={!activeCount} />}
            title='모든 기기를 끊을까요?'
            description={`${user.email} · 로그인된 기기 ${activeCount ?? 0}대에서 로그아웃됩니다.${isSelf ? ' 이 브라우저도 로그아웃됩니다.' : ''}`}
            cancelLabel='취소'
            confirmLabel='모두 끊기'
            pendingLabel='끊는 중'
            onConfirm={handleConfirm}
        />
    )
}
