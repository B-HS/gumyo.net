'use client'

import { MailPlus } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { GmailOAuthButton } from '@features/mail/gmail-oauth-button/gmail-oauth-button'
import { AccountAddDialog } from '@widgets/mail/account-settings/account-add-dialog.client'
import { GmailConnectCard } from '@widgets/mail/gmail-connect/gmail-connect-card.client'

export const AccountAddSection: FC = () => {
    const [isAddOpen, setIsAddOpen] = useState(false)

    const t = useTranslations('settings')

    return (
        <div className='flex flex-col'>
            <GmailConnectCard />
            <div className='flex flex-col gap-2 p-4 sm:flex-row'>
                <GmailOAuthButton />
                <Button type='button' variant='outline' onClick={() => setIsAddOpen(true)}>
                    <MailPlus aria-hidden='true' />
                    {t('addImapAccount')}
                </Button>
            </div>
            <AccountAddDialog open={isAddOpen} onOpenChange={setIsAddOpen} />
        </div>
    )
}
