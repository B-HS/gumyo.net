'use client'

import type { FC } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { useEndSession } from '@entities/gumyo/user-session/user-session.query'
import type { UserSession } from '@entities/gumyo/user-session/user-session.schema'
import { parseUserAgent } from '@features/gumyo/user-agent/parse-user-agent'
import { BarButton } from '@shared/ui/bar-button'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { ListRow } from '@shared/ui/list-row'
import { Timestamp } from '@shared/ui/timestamp'

type UserSessionRowProps = { session: UserSession; canRevoke: boolean }

export const UserSessionRow: FC<UserSessionRowProps> = ({ session: { id, userAgent, userEmail, updatedAt, isCurrent }, canRevoke }) => {
    const { mutateAsync: endSession } = useEndSession()

    const device = parseUserAgent(userAgent)

    const handleConfirm = async () => {
        try {
            await endSession(id)
            return true
        } catch {
            return false
        }
    }

    return (
        <ListRow
            title={device}
            linkTitle={userAgent ?? device}
            trailing={
                <>
                    {isCurrent ? <Badge variant='outline'>지금 세션</Badge> : null}
                    <Timestamp value={updatedAt} titlePrefix='최근 사용' />
                </>
            }
            action={
                canRevoke ? (
                    <ConfirmDialog
                        trigger={<BarButton label='끊기' aria-label={`${device} 끊기`} className='ms-3.5' />}
                        title='이 기기를 끊을까요?'
                        description={`${userEmail} · ${device}에서 로그아웃됩니다.${isCurrent ? ' 이 브라우저도 로그아웃됩니다.' : ''}`}
                        cancelLabel='취소'
                        confirmLabel='끊기'
                        pendingLabel='끊는 중'
                        onConfirm={handleConfirm}
                    />
                ) : undefined
            }
        />
    )
}
