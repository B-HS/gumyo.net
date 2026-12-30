'use client'
'use no memo'

import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import { type FC, useId, useRef, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { Input } from '@sharpening/core/components/input'
import { useDeleteAiKey, useSaveAiKey } from '@entities/trip/ai/ai.query'
import type { AiKeyInput } from '@entities/trip/ai/ai.type'
import { AI_KEY_MIN_LENGTH, aiKeyInputSchema } from '@entities/trip/ai/ai.validate'
import { FORM_ISSUE_OPTIONS } from '@features/trip/form/form-issue'
import { AI_PROVIDER_LABEL } from '@shared/constants/ai-provider'
import type { AiProvider } from '@shared/trip/constants/ai'
import { translateMessage } from '@shared/trip/lib/message-key'
import { BarButton } from '@shared/ui/bar-button'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { joinIds } from '@shared/ui/join-ids'
import { SettingsRow } from '@shared/ui/settings-row'

export type AiKeyFieldProps = {
    provider: AiProvider
    hint: string | null
}

type AiKeyFormValues = Pick<AiKeyInput, 'key'>

const aiKeyFormSchema = aiKeyInputSchema.pick({ key: true })

/**
 * Settings row that saves, replaces or deletes the key of one provider. Each row has its own input and request.
 * A saved key is never shown, only its ending in `hint`. Place it inside an `@container/settings` element.
 */
export const AiKeyField: FC<AiKeyFieldProps> = ({ provider, hint }) => {
    const deleteButtonRef = useRef<HTMLButtonElement>(null)

    const id = useId()
    const t = useTranslations()
    const saveKey = useSaveAiKey()
    const deleteKey = useDeleteAiKey()
    const [isConfirmOpen, setIsConfirmOpen] = useState(false)
    const { control, formState, handleSubmit, register, reset, setFocus } = useForm<AiKeyFormValues>({
        resolver: zodResolver(aiKeyFormSchema, FORM_ISSUE_OPTIONS),
        defaultValues: { key: '' },
    })
    const secret = useWatch({ control, name: 'key' })

    const providerLabel = AI_PROVIDER_LABEL[provider]
    const isSaved = hint !== null
    const isPending = saveKey.isPending || deleteKey.isPending
    const errorKey = formState.errors.key?.message
    const saveLabel = t(isSaved ? 'ai.replaceKey' : 'ai.saveKey')
    const deleteLabel = t('ai.deleteKey')
    const [descriptionId, errorId] = [`${id}-description`, `${id}-error`]

    const toControlName = (label: string) => `${label} — ${providerLabel}`

    const save = ({ key }: AiKeyFormValues) => {
        if (!isPending) saveKey.mutate({ provider, key }, { onSuccess: () => reset() })
    }

    const handleDelete = async () => {
        await deleteKey.mutateAsync(provider)
    }

    const handleCloseAutoFocus = (event: Event) => {
        event.preventDefault()
        if (deleteButtonRef.current) deleteButtonRef.current.focus()
        else setFocus('key')
    }

    return (
        <form noValidate onSubmit={handleSubmit(save)}>
            <SettingsRow
                label={providerLabel}
                htmlFor={id}
                description={<span role='status'>{isSaved ? t('ai.configured', { hint }) : t('ai.notConfigured')}</span>}
                descriptionId={descriptionId}
                error={errorKey && translateMessage(t, errorKey)}
                errorId={errorId}
                action={
                    <>
                        <BarButton
                            type='submit'
                            line='none'
                            label={saveLabel}
                            aria-label={toControlName(saveLabel)}
                            isBusy={saveKey.isPending}
                            isBlocked={deleteKey.isPending || secret.trim().length < AI_KEY_MIN_LENGTH}
                        />
                        {isSaved ? (
                            <BarButton
                                ref={deleteButtonRef}
                                line='none'
                                label={deleteLabel}
                                aria-label={toControlName(deleteLabel)}
                                isBlocked={isPending}
                                className='[&>button]:hover:text-destructive'
                                onClick={() => setIsConfirmOpen(true)}
                            />
                        ) : null}
                    </>
                }>
                <Input
                    {...register('key')}
                    id={id}
                    type='password'
                    autoComplete='new-password'
                    placeholder={t('ai.keyPlaceholder')}
                    readOnly={isPending}
                    aria-label={toControlName(t('ai.key'))}
                    aria-invalid={errorKey ? true : undefined}
                    aria-describedby={joinIds(errorKey && errorId, descriptionId)}
                />
            </SettingsRow>
            <ConfirmDialog
                open={isConfirmOpen}
                title={t('ai.deleteKeyTitle')}
                description={t('ai.deleteKeyDescription', { provider: providerLabel })}
                cancelLabel={t('ui.cancel')}
                confirmLabel={t('common.actions.delete')}
                pendingLabel={t('common.actions.deleting')}
                onOpenChange={setIsConfirmOpen}
                onConfirm={handleDelete}
                onCloseAutoFocus={handleCloseAutoFocus}
            />
        </form>
    )
}
