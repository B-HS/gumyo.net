'use client'

import { useState, type FC, type ReactNode, type RefObject } from 'react'
import { IssuedSecret } from '@features/issued-secret/issued-secret'
import { createCopyMessages } from '@shared/gumyo/lib/create-copy-messages'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { SubmitDialog } from '@shared/ui/submit-dialog'

export type IssuedCredential = { secret: string; usage?: ReactNode }
export type CredentialIssueDialogProps = {
    open: boolean
    title: string
    description?: string
    /** Name of the issued value, such as "토큰" or "API 키". */
    secretName: string
    initialFocusRef: RefObject<HTMLElement | null>
    onOpenChange: (open: boolean) => void
    children: (form: { isPending: boolean; issue: (request: Promise<IssuedCredential>) => void }) => ReactNode
}

/**
 * Dialog with a form and, once `issue` resolves, the issued value. The dialog is locked during the request, and a rejected request keeps the form as it is.
 * The value lives only in this component, and closing asks first because it cannot be read again.
 * A mutation keeps its response as well, so `reset` it and set `gcTime: 0` when the request comes from one.
 */
export const CredentialIssueDialog: FC<CredentialIssueDialogProps> = ({
    open,
    title,
    description,
    secretName,
    initialFocusRef,
    onOpenChange,
    children,
}) => {
    const [credential, setCredential] = useState<IssuedCredential | null>(null)
    const [isLeaving, setIsLeaving] = useState(false)

    const handleOpenChange = (nextOpen: boolean) => {
        if (!nextOpen && credential) {
            setIsLeaving(true)
            return
        }

        onOpenChange(nextOpen)
    }

    const receive = async (request: Promise<IssuedCredential>) => {
        setCredential(await request)
        return false
    }

    return (
        <>
            <SubmitDialog
                slot='credential-issue-dialog'
                open={open}
                title={title}
                description={credential ? undefined : description}
                initialFocusRef={initialFocusRef}
                onOpenChange={handleOpenChange}
                onCloseAutoFocus={() => setCredential(null)}>
                {({ isPending, submit }) =>
                    credential ? (
                        <ScrollFrame contentClassName='flex flex-col'>
                            <IssuedSecret
                                title={`${secretName} 발급됨`}
                                description='지금 복사해 저장하세요. 닫으면 다시 볼 수 없습니다.'
                                secret={credential.secret}
                                copyLabel='복사'
                                copyMessages={createCopyMessages(secretName)}
                                closeLabel='닫기'
                                onClose={() => setIsLeaving(true)}
                            />
                            {credential.usage ? <div className='border-t border-border p-3.5'>{credential.usage}</div> : null}
                        </ScrollFrame>
                    ) : (
                        children({ isPending, issue: (request) => submit(receive(request)) })
                    )
                }
            </SubmitDialog>
            <ConfirmDialog
                open={isLeaving}
                title='값을 저장했나요?'
                description='닫으면 다시 볼 수 없습니다.'
                cancelLabel='취소'
                confirmLabel='닫기'
                isDestructive={false}
                onOpenChange={setIsLeaving}
                onConfirm={() => onOpenChange(false)}
            />
        </>
    )
}
