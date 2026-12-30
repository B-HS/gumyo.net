'use client'

import type { FC } from 'react'
import type { UserSession } from '@entities/gumyo/user-session/user-session.schema'
import { QuickView, type QuickViewProps } from '@features/gumyo/quick-view/quick-view'
import { StatusBadge } from '@features/gumyo/status-badge/status-badge'
import { parseUserAgent } from '@features/gumyo/user-agent/parse-user-agent'
import { UserCell } from '@features/gumyo/user-cell/user-cell'
import { EXPIRED_LABEL } from '@shared/gumyo/constants/label'
import { Timestamp } from '@shared/ui/timestamp'

type SessionQuickViewProps = Pick<QuickViewProps, 'isOpen' | 'onOpenChange'> & {
    session: UserSession
    isExpired: boolean
    /** Whether the viewer has `user:get`. */
    canOpenUsers: boolean
}

export const SessionQuickView: FC<SessionQuickViewProps> = ({
    session: { userId, userEmail, userAgent, ipAddress, impersonatedBy, createdAt, updatedAt, expiresAt, isCurrent },
    isExpired,
    canOpenUsers,
    ...props
}) => (
    <QuickView
        {...props}
        title={parseUserAgent(userAgent)}
        description='세션 요약'
        items={[
            {
                id: 'user',
                label: '사용자',
                value: (
                    <span className='inline-flex max-w-full'>
                        <UserCell userId={userId} email={userEmail} canOpenUsers={canOpenUsers} />
                    </span>
                ),
            },
            {
                id: 'state',
                label: '상태',
                value: <StatusBadge tone={isExpired ? 'neutral' : 'success'} label={isExpired ? EXPIRED_LABEL : '유효'} />,
            },
            ...(isCurrent ? [{ id: 'current', label: '지금 세션', value: '이 브라우저' }] : []),
            ...(impersonatedBy === null ? [] : [{ id: 'impersonated', label: '로그인 방법', value: '관리자가 대신 로그인' }]),
            { id: 'ip', label: 'IP', value: ipAddress ?? '없음', isMono: ipAddress !== null },
            { id: 'created', label: '만든 시각', value: <Timestamp value={createdAt} /> },
            { id: 'updated', label: '최근 사용', value: <Timestamp value={updatedAt} /> },
            { id: 'expires', label: '만료', value: <Timestamp value={expiresAt} /> },
        ]}>
        <div className='flex flex-col gap-1.5 p-3.5'>
            <h3 className='text-2xs text-muted-foreground'>기기 원문</h3>
            <p className='font-mono text-2xs leading-normal wrap-anywhere'>{userAgent ?? '없음'}</p>
        </div>
    </QuickView>
)
