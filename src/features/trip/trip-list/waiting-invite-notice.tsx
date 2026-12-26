import { MailWarning } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { ActionAlert } from '@shared/ui/action-alert'

/** Tells an account without a verified email that an invite waits for it. Only GitHub can verify the email, and the hub notices at the next sign-in. */
export const WaitingInviteNotice: FC = () => {
    const t = useTranslations('trips.waitingInvite')

    return (
        <div className='border-b border-border p-3.5'>
            <ActionAlert variant='warning' icon={<MailWarning />} title={t('title')} description={t('description')} />
        </div>
    )
}
