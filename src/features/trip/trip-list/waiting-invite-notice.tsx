import { MailWarning } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Link } from '@shared/i18n/navigation'
import { VERIFY_EMAIL_PATH } from '@shared/trip/constants/route'
import { ActionAlert } from '@shared/ui/action-alert'

export type WaitingInviteNoticeProps = {
    /** Whether the server can send verification mails. */
    canVerify: boolean
}

/**
 * Tells an account without a verified email that an invite waits for it.
 */
export const WaitingInviteNotice: FC<WaitingInviteNoticeProps> = ({ canVerify }) => {
    const t = useTranslations('trips.waitingInvite')

    return (
        <div className='border-b border-border p-3.5'>
            <ActionAlert
                variant='warning'
                icon={<MailWarning />}
                title={t('title')}
                description={t(canVerify ? 'verify' : 'unavailable')}
                actions={
                    canVerify ? (
                        <Button asChild variant='outline' size='sm'>
                            <Link href={VERIFY_EMAIL_PATH}>{t('action')}</Link>
                        </Button>
                    ) : undefined
                }
            />
        </div>
    )
}
