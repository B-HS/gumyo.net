'use client'

import { MailPlus } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useId } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@sharpening/core/components/dialog'
import type { CreateMailboxAccountParams } from '@entities/mailbox/mailbox.type'
import { AccountForm } from '@features/mail/account-form/account-form'
import { DialogCloseButton } from '@features/mail/account-form/dialog-close-button'
import { GmailOAuthButton } from '@features/mail/gmail-oauth-button/gmail-oauth-button'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { GmailConnectCard } from '@widgets/mail/gmail-connect/gmail-connect-card.client'

type AccountAddSectionProps = {
    open: boolean
    onOpenChange: (open: boolean) => void
    onCreate: (params: CreateMailboxAccountParams) => void
    isCreatePending: boolean
}

export const AccountAddSection: FC<AccountAddSectionProps> = ({ open, onOpenChange, onCreate, isCreatePending }) => {
    const formId = useId()
    const t = useTranslations()

    return (
        <div className='flex flex-col'>
            <GmailConnectCard />
            <div className='flex flex-col gap-2 p-4 sm:flex-row'>
                <GmailOAuthButton />
                <Dialog open={open} onOpenChange={onOpenChange}>
                    <DialogTrigger asChild>
                        <Button type='button' variant='outline'>
                            <MailPlus aria-hidden='true' />
                            {t('settings.addImapAccount')}
                        </Button>
                    </DialogTrigger>
                    <DialogContent hasCloseButton={false} className='max-w-lg'>
                        <DialogHeader className='pe-11'>
                            <DialogTitle>{t('settings.addMailAccount')}</DialogTitle>
                            <DialogDescription>{t('settings.addAccountDesc')}</DialogDescription>
                        </DialogHeader>
                        <ScrollFrame contentClassName='p-4'>
                            <AccountForm id={formId} hasSubmitButton={false} onSubmit={onCreate} isSubmitting={isCreatePending} />
                        </ScrollFrame>
                        <DialogFooter>
                            <Button type='submit' size='sm' form={formId} disabled={isCreatePending}>
                                {isCreatePending ? t('common.saving') : t('settings.addAccount')}
                            </Button>
                        </DialogFooter>
                        <DialogCloseButton />
                    </DialogContent>
                </Dialog>
            </div>
        </div>
    )
}
