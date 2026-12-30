'use client'

import type { FC } from 'react'
import { FormProvider, useFormState, type UseFormReturn, useWatch } from 'react-hook-form'
import type { DocumentFormValues } from '@entities/rirekisyo/document/document-form.schema'
import { CvFields } from '@features/rirekisyo/document-form/cv-fields'
import { ResumeFields } from '@features/rirekisyo/document-form/resume-fields'
import { LEAVE_TEXT } from '@shared/constants/leave-text'
import { RIREKISYO_MESSAGES } from '@shared/rirekisyo/messages/ja'
import { BusyButton } from '@shared/ui/busy-button'
import { preventComposingEnter } from '@shared/ui/prevent-composing-enter'
import { UnsavedChangesGuard } from '@shared/ui/unsaved-changes-guard'

type DocumentFormProps = {
    form: UseFormReturn<DocumentFormValues>
    submitLabel: string
    /** The input is stored and the screen is about to change, so leaving asks nothing. */
    isDone?: boolean
    onSubmit: (values: DocumentFormValues) => Promise<void>
}

const { submitting } = RIREKISYO_MESSAGES.form

/** The browser checks the required title and the number fields. Leaving with unsaved input asks first. It is locked until `onSubmit` settles. */
export const DocumentForm: FC<DocumentFormProps> = ({ form, submitLabel, isDone = false, onSubmit }) => {
    const { control, handleSubmit } = form
    const type = useWatch({ control, name: 'type' })
    const { isDirty, isSubmitting } = useFormState({ control })
    const isBusy = isSubmitting || isDone

    return (
        <FormProvider {...form}>
            <form
                className='mx-auto flex w-full max-w-2xl flex-col gap-4 px-3 py-4 sm:px-4'
                onSubmit={handleSubmit(onSubmit)}
                onKeyDown={preventComposingEnter}>
                {type === 'resume' ? <ResumeFields /> : <CvFields />}
                <BusyButton type='submit' size='lg' className='w-full' isBusy={isBusy}>
                    {isBusy ? submitting : submitLabel}
                </BusyButton>
            </form>
            <UnsavedChangesGuard isDirty={isDirty && !isDone} labels={LEAVE_TEXT.ja} isHistoryGuarded />
        </FormProvider>
    )
}
