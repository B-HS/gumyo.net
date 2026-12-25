'use client'

import { useRouter } from 'next/navigation'
import type { FC } from 'react'
import { useDeleteMailAccount } from '@entities/gumyo/mail-account/mail-account.query'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { formatCount } from '@shared/ui/format-count'

export type MailAccountDeleteDialogProps = {
    account: { id: number; email: string }
    /** Leave it out while it is not known. */
    messageCount: number | undefined
    listHref: string
    open: boolean
    onOpenChange: (open: boolean) => void
}

export const MailAccountDeleteDialog: FC<MailAccountDeleteDialogProps> = ({ account: { id, email }, messageCount, listHref, open, onOpenChange }) => {
    const router = useRouter()
    const { mutateAsync: deleteAccount } = useDeleteMailAccount(() => router.replace(listHref))

    const storedMail = messageCount === undefined ? '받아 둔 메일과' : `받아 둔 메일 ${formatCount(messageCount)}통과`

    const handleConfirm = async () => {
        try {
            await deleteAccount(id)
            return true
        } catch {
            return false
        }
    }

    return (
        <ConfirmDialog
            open={open}
            onOpenChange={onOpenChange}
            title={`'${email}' 계정을 삭제할까요?`}
            description={`${storedMail} 쓰던 임시 보관 메일이 함께 지워지고 되돌릴 수 없습니다. 메일 서버에 있는 원본은 남지만, 쓰던 임시 보관 메일은 메일 서버에 원본이 없습니다.`}
            cancelLabel='취소'
            confirmLabel='삭제'
            pendingLabel='삭제 중'
            onConfirm={handleConfirm}
        />
    )
}
