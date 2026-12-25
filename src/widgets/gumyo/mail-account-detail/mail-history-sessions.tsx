import type { FC } from 'react'
import type { MailSyncSession, MailSyncSessionStatus } from '@entities/gumyo/mail-sync/mail-sync.schema'
import { ALL_MAIL_FOLDERS_LABEL } from '@features/gumyo/mail-account/mail-sync-label.constant'
import { StatusBadge, type StatusBadgeProps } from '@features/gumyo/status-badge/status-badge'
import { LOAD_ERROR_LABELS } from '@shared/gumyo/constants/label'
import { CountText } from '@shared/ui/count-text'
import { EmptyState } from '@shared/ui/empty-state'
import { LabeledProgress } from '@shared/ui/labeled-progress'
import { ListRow } from '@shared/ui/list-row'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'
import { RowList } from '@shared/ui/row-list'
import { Section } from '@shared/ui/section'
import { Timestamp } from '@shared/ui/timestamp'
import type { MailRecords } from '@widgets/gumyo/mail-account-detail/mail-account-overview'

export type MailHistorySessionsProps = { sessions: MailRecords<MailSyncSession> }

const TITLE = '지난 메일 받기'
const SKELETON_COUNT = 1
const BADGE_BY_STATUS = {
    running: { tone: 'warning', label: '진행 중' },
    paused: { tone: 'neutral', label: '멈춤' },
    completed: { tone: 'success', label: '완료' },
    error: { tone: 'danger', label: '실패' },
} as const satisfies Record<MailSyncSessionStatus, Pick<StatusBadgeProps, 'tone' | 'label'>>
const STALLED_BADGE = { tone: 'danger', label: '30분 넘게 멈춤' } as const

/** Rounds of fetching the older mail of an account, with how far each one got. */
export const MailHistorySessions: FC<MailHistorySessionsProps> = ({ sessions: { items, hasFailed, isRetrying, onRetry } }) => (
    <Section title={TITLE}>
        {items && items.length > 0 ? (
            <RowList label={TITLE} hasClosingLine={false}>
                {items.map(({ id, folderName, status, isStalled, syncedCount, totalEstimate, startedAt }) => (
                    <ListRow
                        key={id}
                        leading={<StatusBadge {...(isStalled ? STALLED_BADGE : BADGE_BY_STATUS[status])} />}
                        title={folderName ?? ALL_MAIL_FOLDERS_LABEL}
                        trailing={
                            <>
                                {totalEstimate && status !== 'completed' ? (
                                    <LabeledProgress
                                        layout='inline'
                                        label={`${folderName ?? ALL_MAIL_FOLDERS_LABEL} 진행률`}
                                        value={syncedCount}
                                        max={totalEstimate}
                                    />
                                ) : null}
                                <CountText label='받음' value={syncedCount} />
                                {startedAt ? <Timestamp value={startedAt} titlePrefix='시작' className='max-sm:hidden' /> : null}
                            </>
                        }
                    />
                ))}
            </RowList>
        ) : null}
        {items?.length === 0 ? <EmptyState title='지난 메일을 받은 기록이 없습니다.' size='inline' /> : null}
        {!items && hasFailed ? (
            <LoadError {...LOAD_ERROR_LABELS} title='진행률을 불러오지 못했습니다' isRetrying={isRetrying} onRetry={onRetry} />
        ) : null}
        {!items && !hasFailed ? <ListSkeleton label='진행률 불러오는 중' count={SKELETON_COUNT} hasTrailing hasClosingLine={false} /> : null}
    </Section>
)
