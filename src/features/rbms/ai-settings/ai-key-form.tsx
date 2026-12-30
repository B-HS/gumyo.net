'use client'

import { useTranslations } from 'next-intl'
import type { FC, RefObject, SubmitEvent } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Input } from '@sharpening/core/components/input'
import { AI_FORM_LIMIT } from '@entities/rbms/ai/ai.schema'
import { BusyButton } from '@shared/ui/busy-button'
import { FormField } from '@shared/ui/form-field'

type AiKeyFormProps = {
    inputRef: RefObject<HTMLInputElement | null>
    inputId: string
    label: string
    submitLabel: string
    isPending: boolean
    onSubmitKey: (apiKey: string) => void
    onCancel?: () => void
}

/** Asks for an API key. The key never becomes a state, and the input is emptied before the key is sent. */
export const AiKeyForm: FC<AiKeyFormProps> = ({ inputRef, inputId, label, submitLabel, isPending, onSubmitKey, onCancel }) => {
    const t = useTranslations('pages')
    const tUi = useTranslations('ui')

    const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault()
        const input = inputRef.current
        const apiKey = input?.value.trim() ?? ''
        if (input === null || isPending || apiKey.length < AI_FORM_LIMIT.API_KEY_MIN_LENGTH) return

        input.value = ''
        onSubmitKey(apiKey)
    }

    return (
        <form className='flex flex-col gap-2.5' onSubmit={handleSubmit}>
            <FormField label={label} htmlFor={inputId} hint={t('ai.keyForm.description')}>
                <Input
                    ref={inputRef}
                    id={inputId}
                    type='password'
                    name='api_key'
                    autoComplete='off'
                    spellCheck={false}
                    required
                    minLength={AI_FORM_LIMIT.API_KEY_MIN_LENGTH}
                    maxLength={AI_FORM_LIMIT.API_KEY_MAX_LENGTH}
                    readOnly={isPending}
                    aria-describedby={`${inputId}-hint`}
                />
            </FormField>
            <div className='flex gap-2'>
                <BusyButton type='submit' isBusy={isPending} busyLabel={tUi('loading')}>
                    {submitLabel}
                </BusyButton>
                {onCancel && (
                    <Button type='button' variant='ghost' size='sm' onClick={onCancel}>
                        {tUi('cancel')}
                    </Button>
                )}
            </div>
        </form>
    )
}
