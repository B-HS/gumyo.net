import Link from 'next/link'
import type { MailSyncLog } from '@entities/gumyo/mail-sync/mail-sync.schema'
import { ALL_MAIL_FOLDERS_LABEL } from '@features/gumyo/mail-account/mail-sync-label.constant'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'

/** What a record of a synchronization and a round of older mail have in common. */
type MailSyncRow = Pick<MailSyncLog, 'accountId' | 'accountEmail' | 'folderName'>

export const createMailAccountColumn = (accountPath: string): ResourceTableColumn<MailSyncRow> => ({
    key: 'account',
    label: '계정',
    isPriority: true,
    render: ({ accountId, accountEmail }) => (
        <Link
            href={`${accountPath}/${accountId}`}
            title={accountEmail}
            prefetch={false}
            className='block max-w-36 truncate leading-normal font-medium underline-offset-4 hover:underline md:max-w-56'>
            {accountEmail}
        </Link>
    ),
})

export const MAIL_FOLDER_COLUMN: ResourceTableColumn<MailSyncRow> = {
    key: 'folder',
    label: '폴더',
    render: ({ folderName }) => (
        <span title={folderName ?? undefined} className='block max-w-40 truncate leading-normal'>
            {folderName ?? ALL_MAIL_FOLDERS_LABEL}
        </span>
    ),
}
