import type { MailSyncLog } from '@entities/gumyo/mail-sync/mail-sync.schema'
import { ALL_MAIL_FOLDERS_LABEL, MAIL_SYNC_TYPE_LABEL } from '@features/gumyo/mail-account/mail-sync-label.constant'
import { MailSyncLogStatus } from '@features/gumyo/mail-account/mail-sync-log-status'
import type { PairedListItem } from '@features/gumyo/paired-list/paired-list'
import { CountText } from '@shared/ui/count-text'
import { ListRow } from '@shared/ui/list-row'
import { Timestamp } from '@shared/ui/timestamp'

type MailSyncLogListOptions = Pick<PairedListItem, 'placeholder' | 'foot'> & { logs: readonly MailSyncLog[] }

const describeLog = ({ syncType, folderName, status, errorMessage }: MailSyncLog) => {
    const target = `${MAIL_SYNC_TYPE_LABEL[syncType]} · ${folderName ?? ALL_MAIL_FOLDERS_LABEL}`
    return status === 'error' ? `${errorMessage ?? '이유가 남지 않았습니다.'} (${target})` : target
}

/** Creates the list of the latest synchronizations for `PairedList`. A failed one starts with its reason. */
export const createMailSyncLogList = ({ logs, ...list }: MailSyncLogListOptions): PairedListItem => ({
    ...list,
    id: 'sync-logs',
    title: '최근 동기화',
    emptyTitle: '동기화한 기록이 없습니다.',
    rows: logs.map((log) => (
        <ListRow
            key={log.id}
            leading={<MailSyncLogStatus status={log.status} />}
            title={describeLog(log)}
            trailing={
                <>
                    {log.messagesAdded ? <CountText label='추가' value={log.messagesAdded} /> : null}
                    <Timestamp value={log.startedAt ?? log.createdAt} titlePrefix='시작' />
                </>
            }
        />
    )),
})
