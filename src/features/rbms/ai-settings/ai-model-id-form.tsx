'use client'

import { useTranslations } from 'next-intl'
import { type FC, type SubmitEvent, useState } from 'react'
import { Input } from '@sharpening/core/components/input'
import { AI_FORM_LIMIT } from '@entities/rbms/ai/ai.schema'
import { BusyButton } from '@shared/ui/busy-button'
import { FormField } from '@shared/ui/form-field'

type AiModelIdFormProps = {
    inputId: string
    label: string
    isPending: boolean
    onSubmitModel: (model: string) => void
}

/** Takes the id of a model by hand, for when the provider gave no list. */
export const AiModelIdForm: FC<AiModelIdFormProps> = ({ inputId, label, isPending, onSubmitModel }) => {
    const [modelId, setModelId] = useState('')

    const t = useTranslations('pages')
    const tUi = useTranslations('ui')

    const trimmedModelId = modelId.trim()

    const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault()
        if (!isPending && trimmedModelId !== '') onSubmitModel(trimmedModelId)
    }

    return (
        <form className='flex max-w-80 flex-col gap-2.5' onSubmit={handleSubmit}>
            <FormField label={label} htmlFor={inputId} hint={t('ai.modelIdForm.description')}>
                <Input
                    id={inputId}
                    value={modelId}
                    autoComplete='off'
                    spellCheck={false}
                    maxLength={AI_FORM_LIMIT.MODEL_MAX_LENGTH}
                    readOnly={isPending}
                    aria-describedby={`${inputId}-hint`}
                    className='font-mono'
                    onChange={({ target }) => setModelId(target.value)}
                />
            </FormField>
            <div>
                <BusyButton type='submit' variant='outline' isBusy={isPending} busyLabel={tUi('loading')} disabled={trimmedModelId === ''}>
                    {t('ai.modelIdForm.submit')}
                </BusyButton>
            </div>
        </form>
    )
}
