'use client'

import { useQuery } from '@tanstack/react-query'
import type { FC } from 'react'
import { useEndSession, useEndUserSessions, userSessionListQueryOptions } from '@entities/gumyo/user-session/user-session.query'
import type { UserSession } from '@entities/gumyo/user-session/user-session.schema'
import { parseUserAgent } from '@features/gumyo/user-agent/parse-user-agent'
import { isMissing } from '@shared/gumyo/lib/error-message'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { formatCount } from '@shared/ui/format-count'

type SessionEndDialogProps = {
    session: UserSession
    /** Whether every session of the user ends, not only this one. */
    isEveryDevice: boolean
    /** Whether `session` belongs to the viewer. */
    isOwn: boolean
    isExpired: boolean
    isOpen: boolean
    onOpenChange: (isOpen: boolean) => void
    onCloseAutoFocus: (event: Event) => void
}

const SELF_NOTE = ' 이 브라우저도 로그아웃됩니다.'

const getCountText = (count: number | undefined, hasFailed: boolean) => {
    if (count !== undefined) return `유효한 세션 ${formatCount(count)}개를 모두 끊습니다.`
    return hasFailed ? '유효한 세션을 모두 끊습니다. 세션 수는 불러오지 못했습니다.' : '유효한 세션을 모두 끊습니다. 세션 수를 불러오는 중입니다.'
}

export const SessionEndDialog: FC<SessionEndDialogProps> = ({
    session: { id, userId, userEmail, userAgent, isCurrent },
    isEveryDevice,
    isOwn,
    isExpired,
    isOpen,
    onOpenChange,
    onCloseAutoFocus,
}) => {
    const { mutateAsync: endSession } = useEndSession()
    const { mutateAsync: endUserSessions, isPending: isEndingAll } = useEndUserSessions()
    const { data, isError } = useQuery({
        ...userSessionListQueryOptions({ userId, limit: 1 }),
        enabled: isOpen && isEveryDevice && !isEndingAll,
        staleTime: 0,
    })

    const oneText = isExpired ? '이미 만료된 세션입니다. 기록만 지워집니다.' : '이 기기에서 로그아웃됩니다.'
    const everyText = `${userEmail} · ${getCountText(data?.pagination.total, isError)}${isOwn ? SELF_NOTE : ''}`

    const handleConfirm = async () => {
        try {
            await (isEveryDevice ? endUserSessions(userId) : endSession(id))
            return true
        } catch (error) {
            return isMissing(error)
        }
    }

    return (
        <ConfirmDialog
            open={isOpen}
            onOpenChange={onOpenChange}
            title={isEveryDevice ? '이 사용자의 모든 기기를 끊을까요?' : '이 기기를 끊을까요?'}
            description={isEveryDevice ? everyText : `${parseUserAgent(userAgent)} · ${userEmail} · ${oneText}${isCurrent ? SELF_NOTE : ''}`}
            cancelLabel='취소'
            confirmLabel={isEveryDevice ? '모두 끊기' : '끊기'}
            pendingLabel='끊는 중'
            onConfirm={handleConfirm}
            onCloseAutoFocus={onCloseAutoFocus}
        />
    )
}
