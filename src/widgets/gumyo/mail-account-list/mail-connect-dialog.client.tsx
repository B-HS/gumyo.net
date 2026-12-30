'use client'

import { useQuery } from '@tanstack/react-query'
import { type FC, useRef } from 'react'
import { toast } from 'sonner'
import { mailProvidersQueryOptions, useCreateMailAccount, useTestNewMailAccount } from '@entities/gumyo/mail-account/mail-account.query'
import type { NewMailboxAccount } from '@entities/mailbox/mailbox-connection.schema'
import { getMailConnectErrorMessage } from '@features/gumyo/mail-account/get-mail-connect-error-message'
import { MAIL_ACCOUNT_FORM_LABELS } from '@features/gumyo/mail-account/mail-account-form-labels.constant'
import { createGmailConnectUrl } from '@features/gumyo/mail-account/mail-account-url'
import { MailConnectForm } from '@features/mail-account-form/mail-connect-form.client'
import { LOAD_ERROR_LABELS } from '@shared/gumyo/constants/label'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'
import { SubmitDialog } from '@shared/ui/submit-dialog'

type MailConnectDialogProps = {
    open: boolean
    /** Path that Google returns to. */
    returnPath: string
    onOpenChange: (open: boolean) => void
}

/** Connects a mail account of the user. The password is gone once the dialog has closed. */
export const MailConnectDialog: FC<MailConnectDialogProps> = ({ open, returnPath, onOpenChange }) => {
    const firstRef = useRef<HTMLButtonElement>(null)

    const { data: providers, isError, refetch } = useQuery(mailProvidersQueryOptions())
    const { submit: testAccount, isPending: isTesting } = useTestNewMailAccount()
    const { submit: createAccount } = useCreateMailAccount()

    const create = async (account: NewMailboxAccount) => {
        await createAccount(account)
        toast.success('메일 계정을 연결했습니다.')
    }

    const renderPending = () =>
        isError ? (
            <LoadError {...LOAD_ERROR_LABELS} title='메일 서비스를 불러오지 못했습니다' onRetry={() => refetch()} />
        ) : (
            <ListSkeleton label='메일 서비스 불러오는 중' count={2} />
        )

    return (
        <SubmitDialog slot='mail-connect-dialog' open={open} title='메일 계정 연결' initialFocusRef={firstRef} onOpenChange={onOpenChange}>
            {({ isPending, submit }) =>
                providers ? (
                    <MailConnectForm
                        labels={MAIL_ACCOUNT_FORM_LABELS}
                        providers={providers}
                        gmail={{
                            submit: 'Google 로 이동',
                            hint: 'Google 화면에서 허용하면 이 화면으로 돌아옵니다.',
                            onConnect: () => window.location.assign(createGmailConnectUrl(returnPath)),
                        }}
                        firstRef={firstRef}
                        isPending={isPending}
                        isTesting={isTesting}
                        testAccount={testAccount}
                        createAccount={create}
                        getErrorMessage={getMailConnectErrorMessage}
                        onSubmit={submit}
                    />
                ) : (
                    renderPending()
                )
            }
        </SubmitDialog>
    )
}
