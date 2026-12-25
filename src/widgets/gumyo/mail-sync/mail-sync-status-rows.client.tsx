'use client'

import type { FC } from 'react'
import type { OwnMailAccount } from '@entities/gumyo/mail-account/mail-account.schema'
import type { MailSyncStatus } from '@entities/gumyo/mail-sync/mail-sync.schema'
import { RowList } from '@shared/ui/row-list'
import { Section } from '@shared/ui/section'
import { MailSyncStatusRow } from '@widgets/gumyo/mail-sync/mail-sync-status-row.client'

type MailSyncStatusRowsProps = { accounts: readonly OwnMailAccount[]; statuses: readonly MailSyncStatus[] | undefined }

const TITLE = '계정별 상태'

export const MailSyncStatusRows: FC<MailSyncStatusRowsProps> = ({ accounts, statuses }) => (
    <Section title={TITLE} count={accounts.length} className='shrink-0'>
        <RowList label={TITLE} hasClosingLine={false}>
            {accounts.map((account) => (
                <MailSyncStatusRow key={account.id} account={account} status={statuses?.find(({ accountId }) => accountId === account.id)} />
            ))}
        </RowList>
    </Section>
)
