'use client'

import { TriangleAlert } from 'lucide-react'
import { type FC, useId, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { useRenameSubscription } from '@entities/gumyo/own-calendar/own-calendar.query'
import { useRegenerateIcsToken, useRegenerateToken } from '@entities/hub-calendar/hub-calendar.query'
import type { CalendarSubscription } from '@entities/hub-calendar/hub-calendar.type'
import { CaldavProfileDialog } from '@features/caldav-profile-dialog/caldav-profile-dialog'
import { CopyField } from '@features/gumyo/copy-field/copy-field.client'
import { RecordColumns } from '@features/gumyo/record-detail/record-columns'
import { StatusBadge } from '@features/gumyo/status-badge/status-badge'
import { ACTIVITY_LABEL } from '@shared/gumyo/constants/label'
import { ActionAlert } from '@shared/ui/action-alert'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import type { FactListItem } from '@shared/ui/fact-list'
import { Section } from '@shared/ui/section'
import { SettingsRow } from '@shared/ui/settings-row'
import { Timestamp } from '@shared/ui/timestamp'
import { CALDAV_PROFILE_LABEL } from '@widgets/gumyo/subscription-detail/caldav-profile-label.constant'
import { SubscriptionNameDialog } from '@widgets/gumyo/subscription-detail/subscription-name-dialog.client'

type SubscriptionRecordProps = { subscription: CalendarSubscription }

const createProperties = ({ isActive, lastAccessedAt, createdAt }: CalendarSubscription): FactListItem[] => [
    {
        id: 'active',
        label: '사용 여부',
        value: (
            <span className='inline-flex'>
                <StatusBadge tone={isActive ? 'success' : 'neutral'} label={ACTIVITY_LABEL[isActive ? 'true' : 'false']} />
            </span>
        ),
    },
    {
        id: 'last-accessed',
        label: '마지막 접속',
        value: lastAccessedAt ? <Timestamp value={lastAccessedAt} /> : <span className='text-muted-foreground'>접속 없음</span>,
    },
    { id: 'created', label: '만든 날', value: <Timestamp value={createdAt} format='date' /> },
]

/** Addresses of the calendar of the signed-in user. Both let anyone who has them read the calendar, so they start hidden. */
export const SubscriptionRecord: FC<SubscriptionRecordProps> = ({ subscription }) => {
    const [isNameOpen, setIsNameOpen] = useState(false)
    const [nameDialogKey, setNameDialogKey] = useState(0)
    const [isProfileOpen, setIsProfileOpen] = useState(false)
    const baseId = useId()

    const { mutateAsync: rename } = useRenameSubscription()
    const { mutateAsync: regenerateCaldav } = useRegenerateToken()
    const { mutateAsync: regenerateIcs } = useRegenerateIcsToken()

    const { name, token, caldavUrl, icsUrl, isActive } = subscription
    const addresses = [
        { id: 'caldav', label: 'CalDAV 주소', description: '일정을 읽고 씁니다.', value: caldavUrl, regenerate: regenerateCaldav },
        { id: 'ics', label: 'ICS 주소', description: '일정을 읽기만 합니다.', value: icsUrl, regenerate: regenerateIcs },
    ]

    const openNameDialog = () => {
        setNameDialogKey((key) => key + 1)
        setIsNameOpen(true)
    }

    const handleRegenerate = (regenerate: () => Promise<unknown>) => () =>
        regenerate().then(
            () => true,
            () => false,
        )

    return (
        <>
            {isActive ? null : (
                <div className='shrink-0 border-b border-border p-3.5'>
                    <ActionAlert
                        variant='warning'
                        icon={<TriangleAlert />}
                        title='관리자가 연동을 끊었습니다.'
                        description='두 주소로 일정을 읽을 수 없습니다. 주소를 다시 만들어도 켜지지 않습니다.'
                    />
                </div>
            )}
            <RecordColumns properties={createProperties(subscription)}>
                <Section title='연결 정보' contentClassName='@container/settings [&>:last-child]:border-b-0'>
                    <SettingsRow
                        label='이름'
                        labelId={`${baseId}-name`}
                        isWide
                        action={
                            <Button type='button' variant='ghost' size='bar-sm' aria-label='이름 바꾸기' onClick={openNameDialog}>
                                바꾸기
                            </Button>
                        }>
                        <p aria-labelledby={`${baseId}-name`} className='text-xs leading-5 wrap-anywhere text-foreground'>
                            {name ?? <span className='text-muted-foreground'>이름 없음</span>}
                        </p>
                    </SettingsRow>
                    {addresses.map(({ id, label, description, value, regenerate }) => (
                        <SettingsRow
                            key={id}
                            label={label}
                            htmlFor={`${baseId}-${id}`}
                            description={description}
                            isWide
                            action={
                                <ConfirmDialog
                                    trigger={
                                        <Button type='button' variant='ghost' size='bar-sm' aria-label={`${label} 다시 만들기`}>
                                            다시 만들기
                                        </Button>
                                    }
                                    title={`${label}를 다시 만들까요?`}
                                    description='지금 주소는 바로 쓸 수 없게 됩니다. 연결한 기기에서 다시 등록해야 합니다.'
                                    cancelLabel='취소'
                                    confirmLabel='다시 만들기'
                                    pendingLabel='다시 만드는 중'
                                    onConfirm={handleRegenerate(regenerate)}
                                />
                            }>
                            <CopyField id={`${baseId}-${id}`} label={label} value={value} />
                        </SettingsRow>
                    ))}
                    <SettingsRow
                        label='iPhone, Mac'
                        isWide
                        action={
                            <Button type='button' variant='ghost' size='bar-sm' disabled={!isActive} onClick={() => setIsProfileOpen(true)}>
                                등록 정보
                            </Button>
                        }>
                        <p className='text-xs leading-5 text-muted-foreground'>기기에서 열면 CalDAV 계정이 등록되는 파일을 내려받습니다.</p>
                    </SettingsRow>
                </Section>
            </RecordColumns>
            <SubscriptionNameDialog
                key={nameDialogKey}
                open={isNameOpen}
                title='구독 이름 바꾸기'
                initialName={name ?? undefined}
                submitLabel='바꾸기'
                onOpenChange={setIsNameOpen}
                onSave={rename}
            />
            <CaldavProfileDialog
                open={isProfileOpen && isActive}
                caldavUrl={caldavUrl}
                token={token}
                defaultName={name}
                labels={CALDAV_PROFILE_LABEL}
                onOpenChange={setIsProfileOpen}
            />
        </>
    )
}
