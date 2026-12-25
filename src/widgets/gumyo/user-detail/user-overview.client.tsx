'use client'

import Link from 'next/link'
import { type FC, type ReactNode, useState } from 'react'
import { createPortal } from 'react-dom'
import type { UserDetail } from '@entities/gumyo/user/user.schema'
import { RecordActions } from '@features/gumyo/record-detail/record-actions'
import { RecordColumns } from '@features/gumyo/record-detail/record-columns'
import { StatusBadge } from '@features/gumyo/status-badge/status-badge'
import { CopyButton } from '@shared/ui/copy-button'
import type { FactListItem } from '@shared/ui/fact-list'
import { formatCount } from '@shared/ui/format-count'
import { UserAccessLists } from '@widgets/gumyo/user-detail/user-access-lists.client'
import { UserBanDialog } from '@widgets/gumyo/user-detail/user-ban-dialog.client'
import { ID_COPY_MESSAGES } from '@widgets/gumyo/user-detail/user-detail.constant'
import type { UserDetailAccess } from '@widgets/gumyo/user-detail/user-detail.type'
import { UserSettingsForm } from '@widgets/gumyo/user-detail/user-settings-form.client'

type UserOverviewProps = {
    detail: UserDetail
    isSelf: boolean
    isBanned: boolean
    activeSessionCount: number | undefined
    access: UserDetailAccess
    /** Element below the scroll area that receives the save bar. */
    bottomSlot: HTMLElement | null
}

const createProperties = ({ user, usage }: UserDetail, access: UserDetailAccess): FactListItem[] => {
    const search = `?userId=${encodeURIComponent(user.id)}`
    const createCount = (id: string, label: string, count: number, path: string, isLinked: boolean): FactListItem => {
        const text: ReactNode = formatCount(count)
        return {
            id,
            label,
            value: isLinked ? (
                <Link href={`${path}${search}`} aria-label={`${label} ${formatCount(count)}개 보기`} className='underline underline-offset-4'>
                    {text}
                </Link>
            ) : (
                text
            ),
        }
    }

    return [
        {
            id: 'id',
            label: 'ID',
            isMono: true,
            isControl: true,
            value: (
                <span className='flex items-center justify-end gap-1 py-1'>
                    <span className='min-w-0'>{user.id}</span>
                    <CopyButton
                        text={user.id}
                        label='복사'
                        aria-label='사용자 ID 복사'
                        messages={ID_COPY_MESSAGES}
                        size='xs'
                        className='shrink-0 px-1.5 font-sans'
                    />
                </span>
            ),
        },
        {
            id: 'email-verified',
            label: '이메일 확인',
            value: (
                <span className='inline-flex'>
                    <StatusBadge tone={user.emailVerified ? 'success' : 'neutral'} label={user.emailVerified ? '확인됨' : '확인 안 됨'} />
                </span>
            ),
        },
        { id: 'timezone', label: '시간대', value: user.timezone },
        createCount('mail', '메일 계정', usage.mailAccounts, '/admin/mail/accounts', access.canReadMail),
        createCount('events', '일정', usage.events, '/admin/calendar/events', access.canReadCalendar),
        createCount('assets', '파일', usage.assets, '/admin/drive/assets', access.canReadDrive),
        createCount('comments', '댓글', usage.comments, '/admin/blog/comments', access.canReadComments),
    ]
}

/** Settings, devices, login accounts and properties of a user. */
export const UserOverview: FC<UserOverviewProps> = ({ detail, isSelf, isBanned, activeSessionCount, access, bottomSlot }) => {
    const [isBanOpen, setIsBanOpen] = useState(false)

    const { user, accounts } = detail

    return (
        <>
            <RecordColumns
                properties={createProperties(detail, access)}
                actions={
                    access.canBan && !isBanned ? (
                        <RecordActions
                            items={[
                                {
                                    id: 'ban',
                                    label: '차단',
                                    description: isSelf ? '자기 자신은 차단할 수 없습니다.' : '모든 기기에서 로그아웃됩니다.',
                                    buttonLabel: '차단',
                                    isDisabled: isSelf,
                                    onAction: () => setIsBanOpen(true),
                                },
                            ]}
                        />
                    ) : undefined
                }>
                <UserSettingsForm user={user} isSelf={isSelf} canSetRoles={access.canSetRoles} canUpdateQuota={access.canUpdateQuota}>
                    {({ fields, saveBar }) => (
                        <>
                            {fields}
                            {bottomSlot && saveBar ? createPortal(saveBar, bottomSlot) : null}
                        </>
                    )}
                </UserSettingsForm>
                <UserAccessLists user={user} accounts={accounts} isSelf={isSelf} access={access} />
            </RecordColumns>
            <UserBanDialog user={user} activeSessionCount={activeSessionCount} open={isBanOpen} onOpenChange={setIsBanOpen} />
        </>
    )
}
