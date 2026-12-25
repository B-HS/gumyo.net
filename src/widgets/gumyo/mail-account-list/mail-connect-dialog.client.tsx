'use client'

import { useQuery } from '@tanstack/react-query'
import { type FC, useRef } from 'react'
import { mailProvidersQueryOptions } from '@entities/gumyo/mail-account/mail-account.query'
import { LOAD_ERROR_LABELS } from '@shared/gumyo/constants/label'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'
import { SubmitDialog } from '@shared/ui/submit-dialog'
import { MailConnectForm } from '@widgets/gumyo/mail-account-list/mail-connect-form.client'

type MailConnectDialogProps = { open: boolean; returnPath: string; onOpenChange: (open: boolean) => void }

/** Connects a mail account of the user. The password is gone once the dialog has closed. */
export const MailConnectDialog: FC<MailConnectDialogProps> = ({ open, returnPath, onOpenChange }) => {
    const firstRef = useRef<HTMLButtonElement>(null)

    const { data: providers, isError, refetch } = useQuery(mailProvidersQueryOptions())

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
                    <MailConnectForm providers={providers} returnPath={returnPath} firstRef={firstRef} isPending={isPending} onSubmit={submit} />
                ) : (
                    renderPending()
                )
            }
        </SubmitDialog>
    )
}
