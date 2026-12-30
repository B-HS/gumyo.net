import { TriangleAlert } from 'lucide-react'
import type { FC, PropsWithChildren } from 'react'
import type { AdminMailAccount, AdminMailFolder } from '@entities/gumyo/mail-account/mail-account.schema'
import type { MailSyncLog } from '@entities/gumyo/mail-sync/mail-sync.schema'
import type { MailboxFolder } from '@entities/mailbox/mailbox.schema'
import { MailAccountStatus } from '@features/gumyo/mail-account/mail-account-status'
import { createMailFolderList } from '@features/gumyo/mail-account/mail-folder-list'
import { MAIL_PROVIDER_LABEL } from '@features/gumyo/mail-account/mail-provider.constant'
import { MAIL_ACCOUNT_SYNC_STATUS_LABEL } from '@features/gumyo/mail-account/mail-sync-label.constant'
import { createMailSyncLogList } from '@features/gumyo/mail-account/mail-sync-log-rows'
import { PairedList } from '@features/gumyo/paired-list/paired-list'
import { RecordColumns, type RecordColumnsProps } from '@features/gumyo/record-detail/record-columns'
import { RecordHeader } from '@features/gumyo/record-detail/record-header'
import { LOAD_ERROR_LABELS } from '@shared/gumyo/constants/label'
import { ActionAlert } from '@shared/ui/action-alert'
import { formatCount } from '@shared/ui/format-count'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'
import { SectionMoreLink } from '@shared/ui/section-more-link'
import { Timestamp } from '@shared/ui/timestamp'

export type MailRecords<Item> = {
    /** Leave it out until the records have been read. */
    items: readonly Item[] | undefined
    hasFailed: boolean
    isRetrying: boolean
    onRetry: () => void
}

export type MailAccountOverviewProps = PropsWithChildren<
    Pick<RecordColumnsProps, 'properties' | 'actions'> & {
        account: Pick<AdminMailAccount, 'email' | 'provider' | 'isActive' | 'lastSyncAt' | 'lastSyncStatus'>
        /** Why the latest synchronization failed. */
        lastError: string | null
        folders: MailRecords<AdminMailFolder | MailboxFolder>
        logs: MailRecords<MailSyncLog>
        /** Screen with all records of the account. */
        syncHref: string
    }
>

const SKELETON_COUNT = 4
const PENDING_TEXT = '불러오는 중'
const UNKNOWN_TEXT = '알 수 없음'

const renderPlaceholder = <Item,>({ items, hasFailed, isRetrying, onRetry }: MailRecords<Item>, name: string) => {
    if (items) return undefined
    if (!hasFailed) return <ListSkeleton label={`${name} 불러오는 중`} count={SKELETON_COUNT} hasTrailing />

    return <LoadError {...LOAD_ERROR_LABELS} title={`${name} 불러오지 못했습니다`} isRetrying={isRetrying} onRetry={onRetry} />
}

/** Identity, facts, folders and latest synchronizations of a mail account. `children` is drawn above the two lists. */
export const MailAccountOverview: FC<MailAccountOverviewProps> = ({
    account: { email, provider, isActive, lastSyncAt, lastSyncStatus },
    lastError,
    folders,
    logs,
    syncHref,
    properties,
    actions,
    children,
}) => {
    const messageCount = folders.items?.reduce((total, folder) => total + folder.messageCount, 0)
    const missingText = folders.hasFailed ? UNKNOWN_TEXT : PENDING_TEXT

    const createCountFact = (id: string, label: string, count: number | undefined, unit: string) => ({
        id,
        label,
        value: count === undefined ? missingText : `${formatCount(count)}${unit}`,
        isMuted: count === undefined,
    })

    return (
        <>
            {lastSyncStatus === 'error' && lastError ? (
                <div className='shrink-0 border-b border-border p-3.5'>
                    <ActionAlert
                        variant='destructive'
                        icon={<TriangleAlert />}
                        title='마지막 동기화에 실패했습니다'
                        description={<span className='whitespace-pre-line wrap-anywhere'>{lastError}</span>}
                    />
                </div>
            ) : null}
            <RecordHeader
                title={email}
                description={MAIL_PROVIDER_LABEL[provider]}
                badges={<MailAccountStatus isActive={isActive} lastSyncStatus={lastSyncStatus} />}
                facts={[
                    {
                        id: 'last-sync',
                        label: '마지막 동기화',
                        value: lastSyncAt ? <Timestamp value={lastSyncAt} /> : '없음',
                        isMuted: lastSyncAt === null,
                    },
                    { id: 'result', label: '결과', value: MAIL_ACCOUNT_SYNC_STATUS_LABEL[lastSyncStatus ?? 'pending'] },
                    createCountFact('folders', '폴더 수', folders.items?.length, '개'),
                    createCountFact('messages', '메일 수', messageCount, '통'),
                ]}
            />
            <RecordColumns properties={properties} actions={actions}>
                {children}
                <PairedList
                    lists={[
                        createMailFolderList({ folders: folders.items ?? [], placeholder: renderPlaceholder(folders, '폴더를') }),
                        createMailSyncLogList({
                            logs: logs.items ?? [],
                            placeholder: renderPlaceholder(logs, '동기화 기록을'),
                            foot: { actions: <SectionMoreLink variant='cell' href={syncHref} label='동기화 기록 보기' /> },
                        }),
                    ]}
                />
            </RecordColumns>
        </>
    )
}
