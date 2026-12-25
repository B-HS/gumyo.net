'use client'

import type { FC } from 'react'
import { isBanActive } from '@entities/gumyo/user/is-ban-active'
import { getBanReasonText, type User } from '@entities/gumyo/user/user.schema'
import { QuickView, type QuickViewProps } from '@features/gumyo/quick-view/quick-view'
import { UserRoleBadges } from '@features/gumyo/user-role/user-role-badges'
import { UserStatus } from '@features/gumyo/user-status/user-status'
import { formatFileSize } from '@shared/lib/format-file-size'
import { Timestamp } from '@shared/ui/timestamp'

type UserQuickViewProps = Pick<QuickViewProps, 'isOpen' | 'href' | 'onOpenChange'> & { user: User; now: number }

export const UserQuickView: FC<UserQuickViewProps> = ({ user, now, ...props }) => {
    const banItems = isBanActive(user, now)
        ? [
              { id: 'ban-reason', label: '차단 사유', value: getBanReasonText(user.banReason) },
              { id: 'ban-expires', label: '차단 만료', value: user.banExpires ? <Timestamp value={user.banExpires} /> : '무기한' },
          ]
        : []

    return (
        <QuickView
            {...props}
            title={user.email}
            description='사용자 요약'
            items={[
                { id: 'name', label: '이름', value: user.name },
                {
                    id: 'role',
                    label: '역할',
                    value: (
                        <span className='inline-flex'>
                            <UserRoleBadges role={user.roles.join()} />
                        </span>
                    ),
                },
                { id: 'status', label: '상태', value: <UserStatus user={user} now={now} expiryClassName='hidden' /> },
                ...banItems,
                {
                    id: 'storage',
                    label: '용량',
                    value: `${formatFileSize(user.storageUsedBytes)} / ${formatFileSize(user.storageQuotaBytes)}`,
                    isMono: true,
                },
                { id: 'last-session', label: '최근 접속', value: user.lastSessionAt ? <Timestamp value={user.lastSessionAt} /> : '접속 없음' },
                { id: 'created', label: '가입일', value: <Timestamp value={user.createdAt} /> },
            ]}
        />
    )
}
