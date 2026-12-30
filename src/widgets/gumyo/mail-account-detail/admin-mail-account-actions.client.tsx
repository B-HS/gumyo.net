'use client'

import { useQueryClient } from '@tanstack/react-query'
import { type FC, useState } from 'react'
import { useSetMailAccountActivity, useStartMailSync } from '@entities/gumyo/mail-account/mail-account.query'
import type { AdminMailAccount } from '@entities/gumyo/mail-account/mail-account.schema'
import { RecordActions } from '@features/gumyo/record-detail/record-actions'
import { isNotFoundError } from '@shared/api/api-error'
import { CONSOLE_QUERY_KEY } from '@shared/gumyo/query/query-key'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'

export type AdminMailAccountActionsProps = {
    account: Pick<AdminMailAccount, 'id' | 'email' | 'userEmail' | 'isActive' | 'lastSyncStatus'>
}

const describeSync = ({ isActive, lastSyncStatus }: AdminMailAccountActionsProps['account']) => {
    if (!isActive) return '사용 중지된 계정입니다.'
    return lastSyncStatus === 'running' ? '동기화 중입니다.' : undefined
}

/** Synchronizes an account now, or turns it on or off. A refused change reads the account again, because it may have changed elsewhere. */
export const AdminMailAccountActions: FC<AdminMailAccountActionsProps> = ({ account }) => {
    const [isStopOpen, setIsStopOpen] = useState(false)

    const queryClient = useQueryClient()
    const { mutateAsync: setActivity, isPending: isSwitching } = useSetMailAccountActivity()
    const { mutate: startSync, isPending: isStarting } = useStartMailSync()

    const { id, email, userEmail, isActive } = account

    const refresh = () => void queryClient.invalidateQueries({ queryKey: CONSOLE_QUERY_KEY.MAIL_ACCOUNTS.ALL })

    const switchTo = async (nextIsActive: boolean) => {
        try {
            await setActivity({ id, isActive: nextIsActive })
            return true
        } catch (error) {
            refresh()
            return isNotFoundError(error)
        }
    }

    const handleActivityChange = () => {
        if (isActive) {
            setIsStopOpen(true)
            return
        }
        void switchTo(true)
    }

    return (
        <>
            <RecordActions
                title='작업'
                items={[
                    {
                        id: 'sync',
                        label: '지금 동기화',
                        description: describeSync(account),
                        buttonLabel: '시작',
                        isBusy: isStarting,
                        isDisabled: !isActive,
                        onAction: () => startSync(id, { onError: refresh }),
                    },
                    {
                        id: 'activity',
                        label: '계정 사용',
                        description: isActive ? undefined : '동기화와 발송이 멈췄습니다.',
                        buttonLabel: isActive ? '사용 중지' : '재개',
                        isBusy: isSwitching,
                        onAction: handleActivityChange,
                    },
                ]}
            />
            <ConfirmDialog
                open={isStopOpen}
                onOpenChange={setIsStopOpen}
                title={`'${email}' 계정의 사용을 중지할까요?`}
                description={`${userEmail}의 메일 계정입니다. 동기화와 발송이 멈춥니다. 본인이 다시 켤 수 있습니다.`}
                cancelLabel='취소'
                confirmLabel='사용 중지'
                isDestructive={false}
                onConfirm={() => switchTo(false)}
            />
        </>
    )
}
