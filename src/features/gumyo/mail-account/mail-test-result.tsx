import type { FC } from 'react'
import type { MailConnectionTest } from '@entities/gumyo/mail-account/mail-account.schema'
import { StatusBadge } from '@features/gumyo/status-badge/status-badge'

export type MailTestResultProps = { result: Pick<MailConnectionTest, 'imap' | 'smtp'> }

const SERVERS = [
    { key: 'imap', label: '받기' },
    { key: 'smtp', label: '보내기' },
] as const

/** Whether the account can receive and send, one line each. The reason of the server is shown as it came. */
export const MailTestResult: FC<MailTestResultProps> = ({ result }) => (
    <div data-slot='mail-test-result' role='status' aria-label='연결 확인 결과' className='min-w-0'>
        <dl className='grid min-w-0 gap-px border border-border bg-border'>
            {SERVERS.map(({ key, label }) => {
                const { success, error } = result[key]
                return (
                    <div
                        key={key}
                        className='grid min-h-9 grid-cols-[3rem_minmax(0,1fr)] items-baseline gap-x-3 bg-card px-3.5 py-2 text-xs leading-4'>
                        <dt className='text-muted-foreground'>{label}</dt>
                        <dd className='flex min-w-0 flex-col items-start gap-1'>
                            <StatusBadge tone={success ? 'success' : 'danger'} label={success ? '성공' : '실패'} />
                            {!success && error ? <span className='max-w-full whitespace-pre-line wrap-anywhere text-foreground'>{error}</span> : null}
                        </dd>
                    </div>
                )
            })}
        </dl>
    </div>
)
