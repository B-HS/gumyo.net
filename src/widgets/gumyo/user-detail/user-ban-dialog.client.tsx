'use client'

import { type FC, useRef } from 'react'
import { useBanUser } from '@entities/gumyo/user/user.query'
import type { User } from '@entities/gumyo/user/user.schema'
import { toBanSeconds, type UserBanFormValues } from '@widgets/gumyo/user-detail/user-ban-dialog.schema'
import { UserBanForm } from '@widgets/gumyo/user-detail/user-ban-form.client'
import { SubmitDialog } from '@shared/ui/submit-dialog'

export type UserBanDialogProps = {
    user: Pick<User, 'id' | 'email'>
    /** Leave it out when the sessions could not be read. */
    activeSessionCount?: number
    open: boolean
    onOpenChange: (open: boolean) => void
}

const describeSessions = (count: number | undefined) => {
    if (count === undefined) return '로그인된 모든 기기에서 로그아웃됩니다.'
    return count === 0 ? '지금 로그인된 기기는 없습니다.' : `로그인된 기기 ${count}대에서 로그아웃됩니다.`
}

/** Asks for the reason and the end of a ban. A refused ban keeps the input. */
export const UserBanDialog: FC<UserBanDialogProps> = ({ user, activeSessionCount, open, onOpenChange }) => {
    const reasonRef = useRef<HTMLTextAreaElement>(null)

    const { mutateAsync: banUser } = useBanUser()

    const ban = async (values: UserBanFormValues) => {
        try {
            await banUser({ userId: user.id, banReason: values.reason, banExpiresIn: toBanSeconds(values) })
            return true
        } catch {
            return false
        }
    }

    return (
        <SubmitDialog
            slot='user-ban-dialog'
            open={open}
            title='사용자 차단'
            description={`${user.email} · 로그인할 수 없게 됩니다. ${describeSessions(activeSessionCount)}`}
            initialFocusRef={reasonRef}
            onOpenChange={onOpenChange}>
            {({ isPending, submit }) => <UserBanForm reasonRef={reasonRef} isPending={isPending} onSubmit={(values) => submit(ban(values))} />}
        </SubmitDialog>
    )
}
