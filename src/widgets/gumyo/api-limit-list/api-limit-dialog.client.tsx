'use client'

import { type FC, useRef } from 'react'
import { useUpdateDefaultApiLimit, useUpdateUserApiLimit } from '@entities/gumyo/api-limit/api-limit.query'
import { SubmitDialog } from '@shared/ui/submit-dialog'
import { ApiLimitForm } from '@widgets/gumyo/api-limit-list/api-limit-form.client'
import type { ApiLimitFormValues } from '@widgets/gumyo/api-limit-list/api-limit-form.schema'

/** Whose limit is changed. The user of `new-user` is chosen in the dialog. */
export type ApiLimitTarget = { kind: 'default' } | { kind: 'new-user' } | { kind: 'user'; userId: string; userEmail: string }

export type ApiLimitDialogProps = {
    target: ApiLimitTarget
    perMinute: number
    maxPerMinute: number
    open: boolean
    onOpenChange: (open: boolean) => void
}

const TITLE = { 'default': '기본 한도 바꾸기', 'new-user': '사용자 한도 정하기', 'user': '사용자 한도 바꾸기' } as const satisfies Record<
    ApiLimitTarget['kind'],
    string
>
const DESCRIPTION = {
    'default': '한도를 따로 정하지 않은 모든 사용자에게 적용됩니다.',
    'new-user': '이 사용자의 토큰을 모두 합쳐 셉니다. 관리자는 한도가 없습니다.',
} as const

/** Changes how many requests the programs of a user, or of everybody else, may send in a minute. A refused change keeps the input. */
export const ApiLimitDialog: FC<ApiLimitDialogProps> = ({ target, perMinute, maxPerMinute, open, onOpenChange }) => {
    const inputRef = useRef<HTMLInputElement>(null)
    const userRef = useRef<HTMLButtonElement>(null)

    const { mutateAsync: updateDefault } = useUpdateDefaultApiLimit()
    const { mutateAsync: updateUser } = useUpdateUserApiLimit()

    const needsUser = target.kind === 'new-user'

    const save = async (values: ApiLimitFormValues) => {
        try {
            if (target.kind === 'default') await updateDefault(values.perMinute)
            else await updateUser({ userId: target.kind === 'user' ? target.userId : values.userId, perMinute: values.perMinute })
            return true
        } catch {
            return false
        }
    }

    return (
        <SubmitDialog
            slot='api-limit-dialog'
            open={open}
            title={TITLE[target.kind]}
            description={target.kind === 'user' ? target.userEmail : DESCRIPTION[target.kind]}
            initialFocusRef={needsUser ? userRef : inputRef}
            shouldSelectText={!needsUser}
            onOpenChange={onOpenChange}>
            {({ isPending, submit }) => (
                <ApiLimitForm
                    inputRef={inputRef}
                    userRef={userRef}
                    needsUser={needsUser}
                    perMinute={perMinute}
                    maxPerMinute={maxPerMinute}
                    isPending={isPending}
                    onSubmit={(values) => submit(save(values))}
                />
            )}
        </SubmitDialog>
    )
}
