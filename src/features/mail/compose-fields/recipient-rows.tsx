'use client'

import { useTranslations } from 'next-intl'
import { useState, type FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import type { EmailAddress } from '@entities/mailbox/mailbox.schema'
import { ComposeFieldRow } from '@features/mail/compose-fields/compose-field-row'
import { RecipientInput } from '@features/mail/recipient-input/recipient-input'

export type RecipientField = 'to' | 'cc' | 'bcc'

export type Recipients = Record<RecipientField, EmailAddress[]>

export type RecipientRowsProps = {
    recipients: Recipients
    suggestions: EmailAddress[]
    onChange: (field: RecipientField, addresses: EmailAddress[]) => void
    onPendingTextChange: (field: RecipientField) => (hasPendingText: boolean) => void
    /** Tells the inputs of two forms on one screen apart, such as `reply-`. */
    idPrefix?: string
}

const PLACEHOLDER = { to: 'recipient@example.com', cc: 'cc@example.com', bcc: 'bcc@example.com' } as const satisfies Record<RecipientField, string>

/** Rows for who gets a mail. The one for hidden copies opens on request, or at once when the mail starts with some. */
export const RecipientRows: FC<RecipientRowsProps> = ({ recipients, suggestions, onChange, onPendingTextChange, idPrefix = '' }) => {
    const [isBccShown, setIsBccShown] = useState(recipients.bcc.length > 0)

    const t = useTranslations('mail')

    const renderInput = (field: RecipientField) => (
        <RecipientInput
            id={`${idPrefix}${field}`}
            placeholder={PLACEHOLDER[field]}
            value={recipients[field]}
            onChange={(addresses) => onChange(field, addresses)}
            suggestions={suggestions}
            onPendingTextChange={onPendingTextChange(field)}
        />
    )

    return (
        <>
            <ComposeFieldRow label={t('to')} htmlFor={`${idPrefix}to`}>
                {renderInput('to')}
            </ComposeFieldRow>
            <ComposeFieldRow
                label={t('cc')}
                htmlFor={`${idPrefix}cc`}
                trailing={
                    !isBccShown && (
                        <Button
                            type='button'
                            variant='ghost'
                            size='bar-sm'
                            className='border-s border-border text-muted-foreground hover:text-foreground'
                            onClick={() => setIsBccShown(true)}>
                            {t('addBcc')}
                        </Button>
                    )
                }>
                {renderInput('cc')}
            </ComposeFieldRow>
            {isBccShown && (
                <ComposeFieldRow label={t('bcc')} htmlFor={`${idPrefix}bcc`}>
                    {renderInput('bcc')}
                </ComposeFieldRow>
            )}
        </>
    )
}
