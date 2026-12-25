'use client'

import type { FC } from 'react'
import type { Control } from 'react-hook-form'
import type { MailConnectionFormValues } from '@features/gumyo/mail-account/mail-connection-form.schema'
import { MailServerFieldGroup } from '@features/gumyo/mail-account/mail-server-field-group.client'

export type MailServerFieldsProps = { control: Control<MailConnectionFormValues>; isLocked?: boolean }

/** Address, port and TLS of the servers that receive and send the mail of an account. */
export const MailServerFields: FC<MailServerFieldsProps> = ({ control, isLocked = false }) => (
    <div data-slot='mail-server-fields' className='flex min-w-0 flex-col gap-4'>
        <MailServerFieldGroup control={control} kind='imap' isLocked={isLocked} />
        <MailServerFieldGroup control={control} kind='smtp' isLocked={isLocked} />
    </div>
)
