'use client'

import { useTranslations } from 'next-intl'
import { type FC, useId, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Badge } from '@sharpening/core/components/badge'
import { Button } from '@sharpening/core/components/button'
import { useRegisterAiCredential, useRemoveAiCredential, useValidateAiCredential } from '@entities/rbms/ai/ai.query'
import type { AiCredential, AiProvider } from '@entities/rbms/ai/ai.schema'
import { AiCredentialStatus } from '@features/rbms/ai-settings/ai-credential-status'
import { AiKeyForm } from '@features/rbms/ai-settings/ai-key-form'
import { AI_PROVIDER_LABEL } from '@shared/constants/ai-provider'
import { useSingleFlight } from '@shared/rbms/hooks/use-single-flight'
import { BusyButton } from '@shared/ui/busy-button'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { useFocusHandoff } from '@shared/ui/use-focus-handoff'
import { AiModelPicker } from '@widgets/rbms/settings/ai-model-picker'

type AiProviderCardProps = {
    provider: AiProvider
    credential: AiCredential | undefined
    isActive: boolean
}

export const AiProviderCard: FC<AiProviderCardProps> = ({ provider, credential, isActive }) => {
    const keyInputRef = useRef<HTMLInputElement>(null)
    const replaceButtonRef = useRef<HTMLButtonElement>(null)
    const [isReplacing, setIsReplacing] = useState(false)

    const t = useTranslations('settings.providerCard')
    const tPages = useTranslations('pages')
    const tUi = useTranslations('ui')
    const headingId = useId()
    const register = useRegisterAiCredential()
    const validate = useValidateAiCredential()
    const remove = useRemoveAiCredential()
    const runValidate = useSingleFlight()
    const actionsRef = useFocusHandoff(() => () => keyInputRef.current)
    const formRef = useFocusHandoff(() => () => replaceButtonRef.current)

    const label = AI_PROVIDER_LABEL[provider]

    const handleSubmitKey = (apiKey: string) =>
        register.mutate(
            { provider, apiKey },
            {
                onSuccess: ({ last_error_kind: errorKind, model }) => {
                    setIsReplacing(false)
                    if (errorKind === 'forbidden') toast.warning(t('savedForbidden', { provider: label }))
                    else toast.success(t(model ? 'saved' : 'savedNeedsModel', { provider: label }))
                },
                onSettled: () => register.reset(),
            },
        )

    const handleValidate = () =>
        runValidate(() =>
            validate.mutateAsync(provider, {
                onSuccess: ({ last_error_kind: errorKind }) => {
                    if (errorKind === 'forbidden') toast.warning(t('validForbidden', { provider: label }))
                    else toast.success(t('valid', { provider: label }))
                },
            }),
        )

    const handleRemove = async () => {
        await remove.mutateAsync(provider)
        setIsReplacing(false)
        toast.success(t('removed', { provider: label }))
    }

    const handleRemoveCloseFocus = (event: Event) => {
        if (keyInputRef.current === null) return
        event.preventDefault()
        keyInputRef.current.focus()
    }

    return (
        <section aria-labelledby={headingId} className='flex min-w-0 flex-col gap-3 border-b border-border p-3.5 last:border-b-0'>
            <div className='flex flex-wrap items-center gap-2'>
                <h3 id={headingId} className='text-xs leading-4 font-semibold'>
                    {label}
                </h3>
                <Badge variant={credential ? 'secondary' : 'outline'}>{credential ? t('registered') : t('unregistered')}</Badge>
                {isActive && <Badge>{t('active')}</Badge>}
            </div>
            <p className='text-2xs leading-4 text-muted-foreground'>{tPages(`ai.providerNote.${provider}`)}</p>
            {credential && (
                <>
                    <AiCredentialStatus credential={credential} />
                    <AiModelPicker provider={provider} model={credential.model} />
                    {!isReplacing && (
                        <div ref={actionsRef} className='flex flex-wrap gap-2'>
                            <Button
                                ref={replaceButtonRef}
                                type='button'
                                variant='outline'
                                size='sm'
                                aria-label={t('replaceLabel', { provider: label })}
                                onClick={() => setIsReplacing(true)}>
                                {t('replace')}
                            </Button>
                            <BusyButton
                                type='button'
                                variant='outline'
                                isBusy={validate.isPending}
                                aria-label={t('revalidateLabel', { provider: label })}
                                onClick={handleValidate}>
                                {t('revalidate')}
                            </BusyButton>
                            <ConfirmDialog
                                trigger={
                                    <Button type='button' variant='ghost' size='sm' aria-label={t('removeLabel', { provider: label })}>
                                        {t('remove')}
                                    </Button>
                                }
                                title={t('removeTitle', { provider: label })}
                                description={t('removeDescription')}
                                cancelLabel={tUi('cancel')}
                                confirmLabel={t('removeConfirm')}
                                onConfirm={handleRemove}
                                onCloseAutoFocus={handleRemoveCloseFocus}
                            />
                        </div>
                    )}
                </>
            )}
            {(!credential || isReplacing) && (
                <div ref={formRef}>
                    <AiKeyForm
                        inputRef={keyInputRef}
                        inputId={`${headingId}-api-key`}
                        label={t(credential ? 'newKeyLabel' : 'keyLabel', { provider: label })}
                        submitLabel={t(credential ? 'submitReplace' : 'submitRegister')}
                        isPending={register.isPending}
                        onSubmitKey={handleSubmitKey}
                        onCancel={credential ? () => setIsReplacing(false) : undefined}
                    />
                </div>
            )}
        </section>
    )
}
