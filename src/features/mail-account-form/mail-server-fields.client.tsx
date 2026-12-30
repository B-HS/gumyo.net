'use client'

import type { FC } from 'react'
import type { Control } from 'react-hook-form'
import type { MailConnectionFormValues } from '@features/mail-account-form/mail-connection-form.schema'
import { MailServerFieldGroup, type MailServerFieldGroupProps } from '@features/mail-account-form/mail-server-field-group.client'

export type MailServerFieldsProps = { control: Control<MailConnectionFormValues>; labels: MailServerFieldGroupProps['labels']; isLocked?: boolean }

/** Address, port and TLS of the servers that receive and send the mail of an account. */
export const MailServerFields: FC<MailServerFieldsProps> = ({ control, labels, isLocked = false }) => (
    <div data-slot='mail-server-fields' className='flex min-w-0 flex-col gap-4'>
        <MailServerFieldGroup control={control} kind='imap' labels={labels} isLocked={isLocked} />
        <MailServerFieldGroup control={control} kind='smtp' labels={labels} isLocked={isLocked} />
    </div>
)
