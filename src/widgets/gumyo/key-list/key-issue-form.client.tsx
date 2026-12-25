'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import Link from 'next/link'
import { type FC, type RefObject, useId, useRef } from 'react'
import { type FieldErrors, useController, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { Button } from '@sharpening/core/components/button'
import { Field, FieldLabel } from '@sharpening/core/components/field'
import { Input } from '@sharpening/core/components/input'
import { RadioGroup, RadioGroupItem } from '@sharpening/core/components/radio-group'
import { useIssueSpotifyKey, useIssueSpotifyWidget } from '@entities/gumyo/spotify/spotify.query'
import type { SpotifyAccount } from '@entities/gumyo/spotify/spotify.schema'
import { useIssueWeatherKey } from '@entities/gumyo/weather/weather.query'
import type { IssuedCredential } from '@features/gumyo/credential-issue-dialog/credential-issue-dialog.client'
import { getConsoleErrorMessage } from '@shared/gumyo/lib/error-message'
import { ActionAlert } from '@shared/ui/action-alert'
import { DialogForm } from '@shared/ui/dialog-form'
import { FormField } from '@shared/ui/form-field'
import { OptionSelect } from '@shared/ui/option-select'
import {
    ISSUABLE_KINDS,
    type IssuableKind,
    KEY_LIFETIMES,
    type KeyIssueFormValues,
    keyIssueFormSchema,
    type KeyLifetime,
    readRefusedKeyFields,
    toKeyInput,
} from '@widgets/gumyo/key-list/key-issue-form.schema'
import { getSpotifyAccountName, KEY_KIND_LABEL } from '@widgets/gumyo/key-list/key-row'
import { KeyUsageExample } from '@widgets/gumyo/key-list/key-usage-example'
import { WidgetAddressList } from '@widgets/gumyo/key-list/widget-address-list'

type KeyIssueFormProps = {
    nameRef: RefObject<HTMLInputElement | null>
    defaultKind: IssuableKind
    /** `undefined` while they are read or when reading them failed. */
    accounts: readonly SpotifyAccount[] | undefined
    hasAccountsFailed: boolean
    isPending: boolean
    onRetryAccounts: () => void
    onIssue: (request: Promise<IssuedCredential>) => void
}

const CONNECTION_PATH = '/manage/connections/spotify'
const LIFETIME_LABEL = { '30d': '30일', '90d': '90일', '1y': '1년', 'forever': '만료 없음' } as const satisfies Record<KeyLifetime, string>
const ISSUE_ERROR_MESSAGE = {
    CREDENTIAL_LIMIT_EXCEEDED: '종류마다 20개까지 발급할 수 있습니다. 쓰지 않는 것을 먼저 폐기하세요.',
    VALIDATION_ERROR: '입력을 확인하세요.',
}
const CHOICE_CLASS_NAME =
    'flex h-9 items-center gap-2 border border-border px-2.5 text-xs whitespace-nowrap tabular-nums transition-colors hover:bg-muted/60 has-data-[state=checked]:bg-muted/60'

const describeAccount = (account: SpotifyAccount) => {
    const name = getSpotifyAccountName(account)
    if (!account.isLinked) return `${name} (연결 끊김)`
    return account.isActive ? name : `${name} (사용 안 함)`
}

/** Form that issues a key of any kind but an API token. The hub's reasons appear under the fields, and a failed request keeps the input. */
export const KeyIssueForm: FC<KeyIssueFormProps> = ({ nameRef, defaultKind, accounts, hasAccountsFailed, isPending, onRetryAccounts, onIssue }) => {
    const accountRef = useRef<HTMLSelectElement>(null)

    const id = useId()
    const { control, handleSubmit, setError } = useForm<KeyIssueFormValues>({
        resolver: zodResolver(keyIssueFormSchema),
        defaultValues: {
            kind: defaultKind,
            name: '',
            lifetime: 'forever',
            spotifyAccountId: accounts?.length === 1 ? accounts[0]?.id.toString() : '',
        },
        shouldFocusError: false,
    })
    const { field: kind } = useController({ control, name: 'kind' })
    const { field: name, fieldState: nameState } = useController({ control, name: 'name' })
    const { field: lifetime } = useController({ control, name: 'lifetime' })
    const { field: account, fieldState: accountState } = useController({ control, name: 'spotifyAccountId' })
    const { submit: issueWeatherKey } = useIssueWeatherKey()
    const { submit: issueSpotifyKey } = useIssueSpotifyKey()
    const { submit: issueSpotifyWidget } = useIssueSpotifyWidget()

    const kindLabelId = `${id}-kind`
    const nameId = `${id}-name`
    const accountId = `${id}-account`
    const lifetimeLabelId = `${id}-lifetime`
    const nameError = nameState.error?.message
    const accountError = accountState.error?.message
    const needsAccount = kind.value !== 'weather'
    const hasAccount = Boolean(accounts?.length)

    const focusInvalid = (invalid: { name?: unknown; spotifyAccountId?: unknown }) => {
        if (invalid.name) nameRef.current?.focus()
        else if (invalid.spotifyAccountId) accountRef.current?.focus()
    }

    const sendRequest = async (values: KeyIssueFormValues): Promise<IssuedCredential> => {
        const { name: keyName, expiresInDays, spotifyAccountId } = toKeyInput(values)

        if (values.kind === 'weather') {
            const { key } = await issueWeatherKey({ name: keyName, expiresInDays })
            return { secret: key, usage: <KeyUsageExample kind='weather' /> }
        }
        if (values.kind === 'spotify') {
            const { key } = await issueSpotifyKey({ spotifyAccountId, name: keyName, expiresInDays })
            return { secret: key, usage: <KeyUsageExample kind='spotify' /> }
        }

        const { token, urls } = await issueSpotifyWidget({ spotifyAccountId, name: keyName })
        return { secret: token, usage: <WidgetAddressList urls={urls} /> }
    }

    const requestKey = async (values: KeyIssueFormValues) => {
        try {
            return await sendRequest(values)
        } catch (error) {
            const refused = readRefusedKeyFields(error)
            if (refused.name) setError('name', { message: refused.name })
            if (refused.spotifyAccountId) setError('spotifyAccountId', { message: refused.spotifyAccountId })
            if (refused.name || refused.spotifyAccountId) focusInvalid(refused)
            else toast.error(getConsoleErrorMessage(error, '키를 발급하지 못했습니다.', ISSUE_ERROR_MESSAGE))
            throw error
        }
    }

    const handleInvalid = (errors: FieldErrors<KeyIssueFormValues>) => focusInvalid(errors)

    const renderAccountField = () => {
        if (accounts === undefined)
            return hasAccountsFailed ? (
                <ActionAlert
                    variant='destructive'
                    description='Spotify 계정을 불러오지 못했습니다.'
                    actions={
                        <Button type='button' variant='outline' size='sm' onClick={onRetryAccounts}>
                            다시 시도
                        </Button>
                    }
                />
            ) : (
                <p role='status' className='text-2xs text-muted-foreground'>
                    Spotify 계정을 불러오는 중입니다.
                </p>
            )

        if (accounts.length === 0)
            return (
                <ActionAlert
                    variant='info'
                    description='연결한 Spotify 계정이 없습니다. 계정을 먼저 연결하세요.'
                    actions={
                        <Button asChild variant='outline' size='sm'>
                            <Link href={CONNECTION_PATH}>Spotify 연결</Link>
                        </Button>
                    }
                />
            )

        return (
            <FormField label='Spotify 계정' htmlFor={accountId} error={accountError}>
                <OptionSelect
                    ref={accountRef}
                    id={accountId}
                    name={account.name}
                    value={account.value}
                    placeholder='계정 고르기'
                    options={accounts.map((item) => ({ value: item.id.toString(), label: describeAccount(item) }))}
                    aria-invalid={accountError ? true : undefined}
                    aria-describedby={accountError ? `${accountId}-error` : undefined}
                    onBlur={account.onBlur}
                    onValueChange={account.onChange}
                />
            </FormField>
        )
    }

    return (
        <DialogForm
            submitLabel='발급'
            cancelLabel='취소'
            busyLabel='발급하는 중'
            canSubmit={!needsAccount || hasAccount}
            isPending={isPending}
            onSubmit={() => void handleSubmit((values) => onIssue(requestKey(values)), handleInvalid)()}>
            <div className='flex min-h-0 flex-col gap-4 overflow-y-auto p-4'>
                <Field>
                    <FieldLabel id={kindLabelId} asChild>
                        <span>종류</span>
                    </FieldLabel>
                    <RadioGroup
                        value={kind.value}
                        aria-labelledby={kindLabelId}
                        onValueChange={kind.onChange}
                        onBlur={kind.onBlur}
                        className='grid-cols-1 sm:grid-cols-3'>
                        {ISSUABLE_KINDS.map((value) => (
                            <label key={value} className={CHOICE_CLASS_NAME}>
                                <RadioGroupItem value={value} />
                                {KEY_KIND_LABEL[value]}
                            </label>
                        ))}
                    </RadioGroup>
                </Field>
                <FormField label='이름' htmlFor={nameId} labelAside='선택' error={nameError}>
                    <Input
                        ref={nameRef}
                        id={nameId}
                        name={name.name}
                        value={name.value}
                        autoComplete='off'
                        aria-invalid={nameError ? true : undefined}
                        aria-describedby={nameError ? `${nameId}-error` : undefined}
                        onBlur={name.onBlur}
                        onChange={name.onChange}
                    />
                </FormField>
                {needsAccount ? renderAccountField() : null}
                {kind.value === 'widget' ? null : (
                    <Field>
                        <FieldLabel id={lifetimeLabelId} asChild>
                            <span>만료</span>
                        </FieldLabel>
                        <RadioGroup
                            value={lifetime.value}
                            aria-labelledby={lifetimeLabelId}
                            onValueChange={lifetime.onChange}
                            onBlur={lifetime.onBlur}
                            className='grid-cols-2 sm:grid-cols-4'>
                            {KEY_LIFETIMES.map((value) => (
                                <label key={value} className={CHOICE_CLASS_NAME}>
                                    <RadioGroupItem value={value} />
                                    {LIFETIME_LABEL[value]}
                                </label>
                            ))}
                        </RadioGroup>
                    </Field>
                )}
            </div>
        </DialogForm>
    )
}
