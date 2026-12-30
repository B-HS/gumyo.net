import type { FC } from 'react'
import { Marker } from '@sharpening/core/components/marker'
import type { MailboxConnectionTest } from '@entities/mailbox/mailbox-connection.schema'
import type { MailAccountFormLabels } from '@features/mail-account-form/mail-account-form-labels.type'

export type MailTestResultProps = { result: Pick<MailboxConnectionTest, 'imap' | 'smtp'>; labels: MailAccountFormLabels['result'] }

const SERVER_KEYS = ['imap', 'smtp'] as const

/** Whether the account can receive and send, one line each. The reason of the server is shown as it came. */
export const MailTestResult: FC<MailTestResultProps> = ({ result, labels }) => (
    <div data-slot='mail-test-result' role='status' aria-label={labels.title} className='min-w-0'>
        <dl className='grid min-w-0 gap-px border border-border bg-border'>
            {SERVER_KEYS.map((key) => {
                const { success, error } = result[key]
                return (
                    <div
                        key={key}
                        className='grid min-h-9 grid-cols-[minmax(3rem,auto)_minmax(0,1fr)] items-baseline gap-x-3 bg-card px-3.5 py-2 text-xs leading-4'>
                        <dt className='text-muted-foreground'>{labels[key]}</dt>
                        <dd className='flex min-w-0 flex-col items-start gap-1'>
                            <Marker tone={success ? 'success' : 'destructive'} label={success ? labels.success : labels.failure} />
                            {!success && error ? <span className='max-w-full whitespace-pre-line wrap-anywhere text-foreground'>{error}</span> : null}
                        </dd>
                    </div>
                )
            })}
        </dl>
    </div>
)
