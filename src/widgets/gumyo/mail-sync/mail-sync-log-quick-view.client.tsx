'use client'

import type { FC } from 'react'
import type { AdminMailSyncLog, MailSyncLog } from '@entities/gumyo/mail-sync/mail-sync.schema'
import { ALL_MAIL_FOLDERS_LABEL, MAIL_SYNC_TYPE_LABEL } from '@features/gumyo/mail-account/mail-sync-label.constant'
import { MailSyncLogStatus } from '@features/gumyo/mail-account/mail-sync-log-status'
import { QuickView, type QuickViewProps } from '@features/gumyo/quick-view/quick-view'
import { formatCount } from '@shared/ui/format-count'
import { Section } from '@shared/ui/section'
import { Timestamp } from '@shared/ui/timestamp'

type MailSyncLogQuickViewProps = Pick<QuickViewProps, 'isOpen' | 'onOpenChange'> & {
    /** Only a record of the administrator tells whose account it is. */
    log: MailSyncLog & Partial<Pick<AdminMailSyncLog, 'userEmail'>>
}

const NONE_TEXT = '없음'

const formatOptionalCount = (count: number | null, unit = '') => (count === null ? NONE_TEXT : `${formatCount(count)}${unit}`)

/** One synchronization with the whole reason why it failed. */
export const MailSyncLogQuickView: FC<MailSyncLogQuickViewProps> = ({ log, ...props }) => (
    <QuickView
        {...props}
        title={log.accountEmail}
        description='동기화 기록 요약'
        items={[
            ...(log.userEmail === undefined ? [] : [{ id: 'user', label: '사용자', value: log.userEmail }]),
            { id: 'account', label: '계정', value: log.accountEmail },
            { id: 'folder', label: '폴더', value: log.folderName ?? ALL_MAIL_FOLDERS_LABEL },
            { id: 'type', label: '종류', value: MAIL_SYNC_TYPE_LABEL[log.syncType] },
            {
                id: 'status',
                label: '상태',
                value: (
                    <span className='inline-flex'>
                        <MailSyncLogStatus status={log.status} />
                    </span>
                ),
            },
            { id: 'started', label: '시작', value: <Timestamp value={log.startedAt ?? log.createdAt} /> },
            { id: 'completed', label: '끝', value: log.completedAt ? <Timestamp value={log.completedAt} /> : '끝나지 않음' },
            { id: 'duration', label: '걸린 시간', value: formatOptionalCount(log.durationMs, 'ms'), isMono: true },
            { id: 'added', label: '추가', value: formatOptionalCount(log.messagesAdded), isMono: true },
            { id: 'updated', label: '변경', value: formatOptionalCount(log.messagesUpdated), isMono: true },
            { id: 'deleted', label: '삭제', value: formatOptionalCount(log.messagesDeleted), isMono: true },
        ]}>
        {log.status === 'error' || log.errorMessage ? (
            <Section title='실패 이유' className='shrink-0 last:border-b'>
                <p className='p-3.5 text-xs leading-5 whitespace-pre-wrap wrap-anywhere'>{log.errorMessage ?? '이유가 남지 않았습니다.'}</p>
            </Section>
        ) : null}
    </QuickView>
)
