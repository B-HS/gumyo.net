'use client'
'use no memo'

import { zodResolver } from '@hookform/resolvers/zod'
import { TriangleAlert } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useId, type FC } from 'react'
import { useController, useForm } from 'react-hook-form'
import { Input } from '@sharpening/core/components/input'
import { useIssueApiToken } from '@entities/trip/developer-api/token.query'
import { apiTokenFormSchema, type ApiTokenFormValues } from '@entities/trip/developer-api/token.validate'
import { useToday } from '@shared/hooks/use-today'
import { toDateOnly } from '@shared/lib/date-only'
import { API_TOKEN_LABEL_MAX_LENGTH, API_TOKEN_SCOPES, type ApiTokenScope } from '@shared/trip/constants/developer-api'
import { translateMessage } from '@shared/trip/lib/message-key'
import { translateError } from '@shared/trip/lib/translate-error'
import { ActionAlert } from '@shared/ui/action-alert'
import { BusyButton } from '@shared/ui/busy-button'
import { CheckboxField } from '@shared/ui/checkbox-field'
import { DateInput } from '@shared/ui/date-input'
import { preventComposingEnter } from '@shared/ui/prevent-composing-enter'
import { SettingsRow } from '@shared/ui/settings-row'

export type ApiTokenFormProps = { userId: string; onIssued: (token: string) => void }

const DEFAULT_VALUES: ApiTokenFormValues = { label: '', scopes: ['trips:read'], expiresOn: null }

const SCOPE_LABEL_KEY = {
    'trips:read': 'read',
    'trips:write': 'write',
    'token:inspect': 'inspect',
} as const satisfies Record<ApiTokenScope, string>

export const ApiTokenForm: FC<ApiTokenFormProps> = ({ userId, onIssued }) => {
    const id = useId()
    const t = useTranslations('developerApi')
    const tMessage = useTranslations()
    const today = useToday()
    const issueToken = useIssueApiToken(userId, onIssued)
    const { control, formState, handleSubmit, register, resetField } = useForm<ApiTokenFormValues>({
        resolver: zodResolver(apiTokenFormSchema),
        defaultValues: DEFAULT_VALUES,
    })
    const { field: scopes } = useController({ control, name: 'scopes' })
    const {
        field: { ref: expiresOnRef, value: expiresOn, onChange: changeExpiresOn },
        fieldState: expiresOnState,
    } = useController({ control, name: 'expiresOn' })

    const labelErrorId = `${id}-label-error`
    const scopesLabelId = `${id}-scopes-label`
    const expiresOnErrorId = `${id}-expires-on-error`
    const labelError = formState.errors.label?.message
    const expiresOnError = expiresOnState.error?.message

    const handleScopeChange = (scope: ApiTokenScope, isChecked: boolean) =>
        scopes.onChange(API_TOKEN_SCOPES.filter((item) => (item === scope ? isChecked : scopes.value.includes(item))))

    const submitValues = (values: ApiTokenFormValues) => {
        if (!issueToken.isPending) issueToken.mutate(values, { onSuccess: () => resetField('label') })
    }

    return (
        <form
            method='post'
            noValidate
            aria-label={t('create')}
            className='@container/settings flex flex-col bg-card'
            onSubmit={handleSubmit(submitValues)}
            onKeyDown={preventComposingEnter}>
            <SettingsRow
                label={t('label')}
                htmlFor={`${id}-label`}
                error={labelError && translateMessage(tMessage, labelError)}
                errorId={labelErrorId}
                isWide>
                <Input
                    id={`${id}-label`}
                    className='max-w-sm'
                    autoComplete='off'
                    maxLength={API_TOKEN_LABEL_MAX_LENGTH}
                    placeholder={t('labelPlaceholder')}
                    aria-invalid={Boolean(labelError)}
                    aria-describedby={labelError ? labelErrorId : undefined}
                    {...register('label')}
                />
            </SettingsRow>
            <SettingsRow label={t('scopes')} labelId={scopesLabelId} isWide>
                <div role='group' aria-labelledby={scopesLabelId} className='flex flex-wrap gap-x-4 gap-y-2 py-1'>
                    {API_TOKEN_SCOPES.map((scope) => (
                        <CheckboxField
                            key={scope}
                            label={t(SCOPE_LABEL_KEY[scope])}
                            checked={scopes.value.includes(scope)}
                            onCheckedChange={(isChecked) => handleScopeChange(scope, isChecked)}
                        />
                    ))}
                </div>
            </SettingsRow>
            <SettingsRow
                label={t('expires')}
                htmlFor={`${id}-expires-on`}
                error={expiresOnError && translateMessage(tMessage, expiresOnError)}
                errorId={expiresOnErrorId}
                isWide>
                <DateInput
                    ref={expiresOnRef}
                    id={`${id}-expires-on`}
                    className='max-w-sm'
                    ariaLabel={t('expires')}
                    placeholder={t('never')}
                    clearLabel={t('never')}
                    value={expiresOn}
                    isDateDisabled={(date) => today !== null && toDateOnly(date) <= today}
                    aria-invalid={Boolean(expiresOnError)}
                    aria-describedby={expiresOnError ? expiresOnErrorId : undefined}
                    onChange={changeExpiresOn}
                    onClear={() => changeExpiresOn(null)}
                />
            </SettingsRow>
            <div className='flex flex-col items-start gap-2.5 border-b border-border px-3.5 py-2.5'>
                {issueToken.error && !issueToken.isPending ? (
                    <ActionAlert
                        variant='destructive'
                        icon={<TriangleAlert />}
                        title={t('error')}
                        description={translateError(tMessage, issueToken.error)}
                        className='px-4 py-3.5'
                    />
                ) : null}
                <BusyButton type='submit' isBusy={issueToken.isPending} disabled={scopes.value.length === 0}>
                    {t('create')}
                </BusyButton>
            </div>
        </form>
    )
}
