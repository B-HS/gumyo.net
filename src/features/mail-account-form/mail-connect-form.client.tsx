'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { hashKey } from '@tanstack/react-query'
import { type FC, type RefObject, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import type { MailboxConnectionTest, MailboxProviderOption, NewMailboxAccount } from '@entities/mailbox/mailbox-connection.schema'
import type { MailboxProvider } from '@entities/mailbox/mailbox.schema'
import { listRefusedMailFields } from '@features/mail-account-form/list-refused-mail-fields'
import type { MailAccountFormLabels } from '@features/mail-account-form/mail-account-form-labels.type'
import { MailConnectField } from '@features/mail-account-form/mail-connect-field.client'
import {
    createMailConnectionFormSchema,
    type MailConnectionFormValues,
    toMailServerValues,
    toNewMailAccount,
} from '@features/mail-account-form/mail-connection-form.schema'
import { MailProviderChoices } from '@features/mail-account-form/mail-provider-choices.client'
import { MAIL_PROVIDER_NEEDS } from '@features/mail-account-form/mail-provider-needs.constant'
import { MailServerFields } from '@features/mail-account-form/mail-server-fields.client'
import { MailTestResult } from '@features/mail-account-form/mail-test-result'
import { ActionAlert } from '@shared/ui/action-alert'
import { BusyButton } from '@shared/ui/busy-button'
import { DialogForm } from '@shared/ui/dialog-form'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

export type MailConnectFormProps = {
    labels: MailAccountFormLabels
    /** Services to choose from. */
    providers: readonly MailboxProviderOption[]
    /** Goes to Google. Pass it when `providers` has Gmail. */
    gmail?: { submit: string; hint: string; onConnect: () => void }
    firstRef: RefObject<HTMLButtonElement | null>
    isPending: boolean
    isTesting: boolean
    testAccount: (account: NewMailboxAccount) => Promise<MailboxConnectionTest>
    /** Rejects when the account was not saved. The form then shows why. */
    createAccount: (account: NewMailboxAccount) => Promise<unknown>
    /** The sentence for a refusal that names no field. */
    getErrorMessage: (error: unknown, fallback: string) => string
    onSubmit: (request: Promise<boolean>) => void
}
type TestedConnection = { values: MailConnectionFormValues; result: MailboxConnectionTest }

/** Asks only for what the chosen mail service needs. The account can be saved once these very values have passed the test. Put it in `SubmitDialog`. */
export const MailConnectForm: FC<MailConnectFormProps> = ({
    labels,
    providers,
    gmail,
    firstRef,
    isPending,
    isTesting,
    testAccount,
    createAccount,
    getErrorMessage,
    onSubmit,
}) => {
    const [chosenId, setChosenId] = useState<MailboxProvider | null>(null)
    const [tested, setTested] = useState<TestedConnection | null>(null)
    const [errorMessage, setErrorMessage] = useState<string | null>(null)

    const { control, getValues, handleSubmit, reset, setError } = useForm<MailConnectionFormValues>({
        resolver: zodResolver(createMailConnectionFormSchema(labels.invalid)),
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

    const chosenGmail = chosenId === 'gmail' ? gmail : undefined
    const needs = chosenId === null ? null : MAIL_PROVIDER_NEEDS[chosenId]
    const result = tested !== null && hashKey([tested.values]) === hashKey([values]) ? tested.result : null

    const handleChoose = ({ id, imap, smtp }: MailboxProviderOption) => {
        setChosenId(id)
        setTested(null)
        setErrorMessage(null)
        if (id !== 'gmail') reset({ ...getValues(), provider: id, password: '', ...toMailServerValues({ imap, smtp }) })
    }

    const showError = (error: unknown, fallback: string) => {
        const issues = listRefusedMailFields(error, labels)
        setErrorMessage(issues.length > 0 ? null : getErrorMessage(error, fallback))
        issues.forEach((issue, index) => setError(issue.name, { message: issue.message }, { shouldFocus: index === 0 }))
    }

    const test = async (checked: MailConnectionFormValues) => {
        const testedValues = getValues()
        setTested(null)
        setErrorMessage(null)
        try {
            setTested({ values: testedValues, result: await testAccount(toNewMailAccount(checked)) })
        } catch (error) {
            showError(error, labels.testFailed)
        }
    }

    const save = async (checked: MailConnectionFormValues) => {
        setErrorMessage(null)
        try {
            await createAccount(toNewMailAccount(checked))
            return true
        } catch (error) {
            showError(error, labels.saveFailed)
            return false
        }
    }

    const handleFormSubmit = () => {
        if (chosenGmail) chosenGmail.onConnect()
        else void handleSubmit((checked) => onSubmit(save(checked)))()
    }

    return (
        <DialogForm
            submitLabel={chosenGmail?.submit ?? labels.submit}
            cancelLabel={labels.cancel}
            busyLabel={labels.submitting}
            canSubmit={chosenGmail !== undefined || result?.success === true}
            isPending={isPending}
            onSubmit={handleFormSubmit}>
            <ScrollFrame contentClassName='flex flex-col gap-4 p-4'>
                <MailProviderChoices
                    providers={providers}
                    value={chosenId}
                    labels={labels}
                    firstRef={firstRef}
                    isLocked={isPending}
                    onChoose={handleChoose}
                />
                {chosenGmail ? <p className='text-xs leading-relaxed text-muted-foreground'>{chosenGmail.hint}</p> : null}
                {needs?.password ? (
                    <>
                        <MailConnectField control={control} name='email' labels={labels} isLocked={isPending} />
                        <MailConnectField control={control} name='displayName' labels={labels} isOptional isLocked={isPending} />
                        <MailConnectField
                            control={control}
                            name='username'
                            labels={labels}
                            isOptional
                            hint={labels.usernameHint}
                            isLocked={isPending}
                        />
                        <MailConnectField
                            control={control}
                            name='password'
                            labels={labels}
                            hint={needs.servers ? undefined : labels.passwordHint}
                            isLocked={isPending}
                        />
                        {needs.servers ? <MailServerFields control={control} labels={labels} isLocked={isPending} /> : null}
                        <div className='flex flex-col items-start gap-3'>
                            <BusyButton
                                type='button'
                                variant='outline'
                                disabled={isPending}
                                isBusy={isTesting}
                                busyLabel={labels.testing}
                                onClick={() => void handleSubmit(test)()}>
                                {labels.test}
                            </BusyButton>
                            {result ? (
                                <div className='w-full'>
                                    <MailTestResult result={result} labels={labels.result} />
                                </div>
                            ) : (
                                <p className='text-2xs text-muted-foreground'>{labels.testHint}</p>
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
