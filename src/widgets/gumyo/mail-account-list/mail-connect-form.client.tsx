'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { hashKey } from '@tanstack/react-query'
import { type FC, type RefObject, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { useCreateMailAccount, useTestNewMailAccount } from '@entities/gumyo/mail-account/mail-account.query'
import type { MailConnectionTest, MailProvider, MailProviderOption } from '@entities/gumyo/mail-account/mail-account.schema'
import { createGmailConnectUrl } from '@features/gumyo/mail-account/mail-account-url'
import {
    type MailConnectionFormValues,
    mailConnectionFormSchema,
    toMailServerValues,
    toNewMailAccount,
} from '@features/gumyo/mail-account/mail-connection-form.schema'
import { MAIL_PROVIDER_NEEDS } from '@features/gumyo/mail-account/mail-provider.constant'
import { MailServerFields } from '@features/gumyo/mail-account/mail-server-fields.client'
import { MailTestResult } from '@features/gumyo/mail-account/mail-test-result'
import { ActionAlert } from '@shared/ui/action-alert'
import { BusyButton } from '@shared/ui/busy-button'
import { DialogForm } from '@shared/ui/dialog-form'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { MailConnectField } from '@widgets/gumyo/mail-account-list/mail-connect-field.client'
import { MailProviderChoices } from '@widgets/gumyo/mail-account-list/mail-provider-choices.client'
import { readMailConnectError } from '@widgets/gumyo/mail-account-list/read-mail-connect-error'

type MailConnectFormProps = {
    providers: readonly MailProviderOption[]
    /** Path that Google returns to. */
    returnPath: string
    firstRef: RefObject<HTMLButtonElement | null>
    isPending: boolean
    onSubmit: (request: Promise<boolean>) => void
}
type TestedConnection = { values: MailConnectionFormValues; result: MailConnectionTest }

const PASSWORD_HINT = '메일 설정에서 IMAP 사용을 켜야 합니다. 2단계 인증을 쓰면 앱 비밀번호를 입력하세요.'

/** Asks only for what the chosen mail service needs. The account can be saved once these very values have passed the test. */
export const MailConnectForm: FC<MailConnectFormProps> = ({ providers, returnPath, firstRef, isPending, onSubmit }) => {
    const [chosenId, setChosenId] = useState<MailProvider | null>(null)
    const [tested, setTested] = useState<TestedConnection | null>(null)
    const [errorMessage, setErrorMessage] = useState<string | null>(null)

    const { control, getValues, handleSubmit, reset, setError } = useForm<MailConnectionFormValues>({
        resolver: zodResolver(mailConnectionFormSchema),
        defaultValues: {
            provider: 'imap',
            email: '',
            displayName: '',
            username: '',
            password: '',
            ...toMailServerValues({ imap: null, smtp: null }),
        },
    })
    const values = useWatch({ control })
    const { submit: testAccount, isPending: isTesting } = useTestNewMailAccount()
    const { submit: createAccount } = useCreateMailAccount()

    const isGmail = chosenId === 'gmail'
    const needs = chosenId === null ? null : MAIL_PROVIDER_NEEDS[chosenId]
    const result = tested !== null && hashKey([tested.values]) === hashKey([values]) ? tested.result : null

    const handleChoose = ({ id, imap, smtp }: MailProviderOption) => {
        setChosenId(id)
        setTested(null)
        setErrorMessage(null)
        if (id !== 'gmail') reset({ ...getValues(), provider: id, password: '', ...toMailServerValues({ imap, smtp }) })
    }

    const showError = (error: unknown, fallback: string) => {
        const { issues, message } = readMailConnectError(error, fallback)
        setErrorMessage(message)
        issues.forEach((issue, index) => setError(issue.name, { message: issue.message }, { shouldFocus: index === 0 }))
    }

    const test = async (checked: MailConnectionFormValues) => {
        const testedValues = getValues()
        setTested(null)
        setErrorMessage(null)
        try {
            setTested({ values: testedValues, result: await testAccount(toNewMailAccount(checked)) })
        } catch (error) {
            showError(error, '연결을 확인하지 못했습니다.')
        }
    }

    const save = async (checked: MailConnectionFormValues) => {
        setErrorMessage(null)
        try {
            await createAccount(toNewMailAccount(checked))
            toast.success('메일 계정을 연결했습니다.')
            return true
        } catch (error) {
            showError(error, '메일 계정을 연결하지 못했습니다.')
            return false
        }
    }

    const handleFormSubmit = () => {
        if (isGmail) window.location.assign(createGmailConnectUrl(returnPath))
        else void handleSubmit((checked) => onSubmit(save(checked)))()
    }

    return (
        <DialogForm
            submitLabel={isGmail ? 'Google 로 이동' : '연결'}
            cancelLabel='취소'
            busyLabel='연결하는 중'
            canSubmit={isGmail || result?.success === true}
            isPending={isPending}
            onSubmit={handleFormSubmit}>
            <ScrollFrame contentClassName='flex flex-col gap-4 p-4'>
                <MailProviderChoices providers={providers} value={chosenId} firstRef={firstRef} isLocked={isPending} onChoose={handleChoose} />
                {isGmail ? <p className='text-xs leading-relaxed text-muted-foreground'>Google 화면에서 허용하면 이 화면으로 돌아옵니다.</p> : null}
                {needs?.password ? (
                    <>
                        <MailConnectField control={control} name='email' label='이메일' isLocked={isPending} />
                        <MailConnectField control={control} name='displayName' label='표시 이름' isOptional isLocked={isPending} />
                        <MailConnectField
                            control={control}
                            name='username'
                            label='사용자 이름'
                            isOptional
                            hint='비우면 이메일을 씁니다.'
                            isLocked={isPending}
                        />
                        <MailConnectField
                            control={control}
                            name='password'
                            label='비밀번호'
                            hint={needs.servers ? undefined : PASSWORD_HINT}
                            isLocked={isPending}
                        />
                        {needs.servers ? <MailServerFields control={control} isLocked={isPending} /> : null}
                        <div className='flex flex-col items-start gap-3'>
                            <BusyButton
                                type='button'
                                variant='outline'
                                disabled={isPending}
                                isBusy={isTesting}
                                busyLabel='확인하는 중'
                                onClick={() => void handleSubmit(test)()}>
                                연결 확인
                            </BusyButton>
                            {result ? (
                                <div className='w-full'>
                                    <MailTestResult result={result} />
                                </div>
                            ) : (
                                <p className='text-2xs text-muted-foreground'>연결을 확인한 뒤 저장할 수 있습니다.</p>
                            )}
                        </div>
                    </>
                ) : null}
                <div role='alert' className='empty:hidden'>
                    {errorMessage ? <ActionAlert variant='destructive' description={errorMessage} /> : null}
                </div>
            </ScrollFrame>
        </DialogForm>
    )
}
