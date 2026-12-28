'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { ChevronDown } from 'lucide-react'
import { type FC, type RefObject, useId, useRef } from 'react'
import { useController, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { Button } from '@sharpening/core/components/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@sharpening/core/components/collapsible'
import { Field, FieldError, FieldLabel } from '@sharpening/core/components/field'
import { Input } from '@sharpening/core/components/input'
import { RadioGroup, RadioGroupItem } from '@sharpening/core/components/radio-group'
import { useIssueMyApiToken } from '@entities/gumyo/api-token/api-token.query'
import type { GrantablePermission } from '@entities/gumyo/api-token/api-token.schema'
import { ApiPermissionPicker } from '@features/gumyo/api-permission/api-permission-picker'
import type { IssuedCredential } from '@features/gumyo/credential-issue-dialog/credential-issue-dialog.client'
import { getConsoleErrorMessage } from '@shared/gumyo/lib/error-message'
import { ActionAlert } from '@shared/ui/action-alert'
import { DialogForm } from '@shared/ui/dialog-form'
import { FormField } from '@shared/ui/form-field'
import {
    type ApiTokenIssueFormValues,
    apiTokenIssueFormSchema,
    readRefusedTokenFields,
    TOKEN_LIFETIMES,
    toApiTokenInput,
} from '@widgets/gumyo/own-api-token-list/api-token-issue-form.schema'
import { ApiTokenUsageExample } from '@widgets/gumyo/own-api-token-list/api-token-usage-example'

export type ApiTokenIssueFormProps = {
    nameRef: RefObject<HTMLInputElement | null>
    /** `undefined` while they are read or when reading them failed. */
    choices: readonly GrantablePermission[] | undefined
    hasChoicesFailed: boolean
    isPending: boolean
    onRetryChoices: () => void
    onIssue: (request: Promise<IssuedCredential>) => void
}

const LIFETIME_LABEL = { '30': '30일', '90': '90일', '365': '1년' } as const satisfies Record<(typeof TOKEN_LIFETIMES)[number], string>
const ISSUE_ERROR_MESSAGE = { CREDENTIAL_LIMIT_EXCEEDED: '토큰은 20개까지 발급할 수 있습니다. 쓰지 않는 것을 먼저 폐기하세요.' }
/** What a permission does beyond its name. */
const PERMISSION_NOTES = [
    { permission: 'own:mail:send', text: '메일 보내기: 내 계정으로 메일이 실제로 나갑니다.' },
    { permission: 'own:drive:write', text: '파일 쓰기: 파일을 누구나 볼 수 있게 바꾸는 것도 됩니다.' },
    { permission: 'own:ai:write', text: 'AI 쓰기: 연결한 AI 를 불러 사용량이 늘어납니다.' },
    { permission: 'all:site:delete', text: '블로그 링크 삭제: 저장할 때 있던 링크를 뺄 수 있습니다.' },
] as const

/** Form that issues an API token. The hub's reasons appear under the fields, and a failed request keeps the input. */
export const ApiTokenIssueForm: FC<ApiTokenIssueFormProps> = ({ nameRef, choices, hasChoicesFailed, isPending, onRetryChoices, onIssue }) => {
    const permissionsRef = useRef<HTMLDivElement>(null)

    const id = useId()
    const { control, handleSubmit, setError } = useForm<ApiTokenIssueFormValues>({
        resolver: zodResolver(apiTokenIssueFormSchema),
        defaultValues: { name: '', lifetime: '90', permissions: [] },
        shouldFocusError: false,
    })
    const { field: name, fieldState: nameState } = useController({ control, name: 'name' })
    const { field: lifetime } = useController({ control, name: 'lifetime' })
    const { field: permissions, fieldState: permissionsState } = useController({ control, name: 'permissions' })
    const { submit: issueToken } = useIssueMyApiToken()

    const nameId = `${id}-name`
    const lifetimeLabelId = `${id}-lifetime`
    const permissionsLabelId = `${id}-permissions`
    const nameError = nameState.error?.message
    const permissionsError = permissionsState.error?.message
    const endpoints = (choices ?? [])
        .filter((choice) => permissions.value.includes(choice.name))
        .flatMap((choice) => choice.endpoints.map(({ method, path }) => `${method} ${path}`))
    const shownEndpoints = [...new Set(endpoints)]
    const notes = PERMISSION_NOTES.filter(({ permission }) => permissions.value.includes(permission))

    const focusInvalid = (invalid: { name?: unknown; permissions?: unknown }) => {
        if (invalid.name) nameRef.current?.focus()
        else if (invalid.permissions) permissionsRef.current?.focus()
    }

    const requestToken = async (values: ApiTokenIssueFormValues): Promise<IssuedCredential> => {
        try {
            const { token } = await issueToken(toApiTokenInput(values))
            return { secret: token, usage: <ApiTokenUsageExample permissions={values.permissions} /> }
        } catch (error) {
            const refused = readRefusedTokenFields(error)
            if (refused.name) setError('name', { message: refused.name })
            if (refused.permissions) setError('permissions', { message: refused.permissions })
            if (refused.name || refused.permissions) focusInvalid(refused)
            else toast.error(getConsoleErrorMessage(error, '토큰을 발급하지 못했습니다.', ISSUE_ERROR_MESSAGE))
            throw error
        }
    }

    const renderPermissions = () => {
        if (choices) return <ApiPermissionPicker choices={choices} value={permissions.value} disabled={isPending} onChange={permissions.onChange} />

        return hasChoicesFailed ? (
            <ActionAlert
                variant='destructive'
                description='고를 수 있는 권한을 불러오지 못했습니다.'
                actions={
                    <Button type='button' variant='outline' size='sm' onClick={onRetryChoices}>
                        다시 시도
                    </Button>
                }
            />
        ) : (
            <p role='status' className='text-2xs text-muted-foreground'>
                고를 수 있는 권한을 불러오는 중입니다.
            </p>
        )
    }

    return (
        <DialogForm
            submitLabel='발급'
            cancelLabel='취소'
            busyLabel='발급하는 중'
            canSubmit={choices !== undefined}
            isPending={isPending}
            onSubmit={() => void handleSubmit((values) => onIssue(requestToken(values)), focusInvalid)()}>
            <div className='flex min-h-0 flex-col gap-4 overflow-y-auto p-4'>
                <FormField label='이름' htmlFor={nameId} labelAside='선택' error={nameError}>
                    <Input
                        ref={nameRef}
                        id={nameId}
                        name={name.name}
                        value={name.value}
                        placeholder='쓰는 곳, 예: 일정 동기화'
                        autoComplete='off'
                        aria-invalid={nameError ? true : undefined}
                        aria-describedby={nameError ? `${nameId}-error` : undefined}
                        onBlur={name.onBlur}
                        onChange={name.onChange}
                    />
                </FormField>
                <Field>
                    <FieldLabel id={lifetimeLabelId} asChild>
                        <span>만료</span>
                    </FieldLabel>
                    <RadioGroup
                        value={lifetime.value}
                        aria-labelledby={lifetimeLabelId}
                        onValueChange={lifetime.onChange}
                        onBlur={lifetime.onBlur}
                        className='grid-cols-3'>
                        {TOKEN_LIFETIMES.map((value) => (
                            <label
                                key={value}
                                className='flex h-9 items-center gap-2 border border-border px-2.5 text-xs whitespace-nowrap tabular-nums transition-colors hover:bg-muted/60 has-data-[state=checked]:bg-muted/60'>
                                <RadioGroupItem value={value} />
                                {LIFETIME_LABEL[value]}
                            </label>
                        ))}
                    </RadioGroup>
                </Field>
                <Field>
                    <FieldLabel id={permissionsLabelId} asChild data-invalid={Boolean(permissionsError)}>
                        <span>권한</span>
                    </FieldLabel>
                    <div
                        ref={permissionsRef}
                        role='group'
                        tabIndex={-1}
                        aria-labelledby={permissionsLabelId}
                        aria-describedby={permissionsError ? `${permissionsLabelId}-error` : undefined}>
                        {renderPermissions()}
                    </div>
                    <FieldError id={`${permissionsLabelId}-error`} className='leading-4'>
                        {permissionsError}
                    </FieldError>
                    {notes.length > 0 ? (
                        <ul className='flex flex-col gap-1 text-2xs leading-4 text-warning'>
                            {notes.map(({ permission, text }) => (
                                <li key={permission}>{text}</li>
                            ))}
                        </ul>
                    ) : null}
                </Field>
                {shownEndpoints.length > 0 ? (
                    <Collapsible className='border border-border'>
                        <CollapsibleTrigger asChild>
                            <Button
                                type='button'
                                variant='ghost'
                                size='bar-sm'
                                className='group h-9 w-full justify-between px-2.5 text-xs font-normal'>
                                <span>
                                    부를 수 있는 주소 <span className='tabular-nums'>{shownEndpoints.length}개</span>
                                </span>
                                <ChevronDown aria-hidden='true' className='transition-transform group-data-[state=open]:rotate-180' />
                            </Button>
                        </CollapsibleTrigger>
                        <CollapsibleContent>
                            <ul
                                translate='no'
                                className='flex flex-col gap-1 border-t border-border bg-muted/40 px-2.5 py-2 font-mono text-2xs leading-4'>
                                {shownEndpoints.map((endpoint) => (
                                    <li key={endpoint} className='break-all'>
                                        {endpoint}
                                    </li>
                                ))}
                            </ul>
                        </CollapsibleContent>
                    </Collapsible>
                ) : null}
            </div>
        </DialogForm>
    )
}
