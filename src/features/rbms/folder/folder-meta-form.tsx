'use client'

import { useTranslations } from 'next-intl'
import { type ChangeEvent, type FC, type KeyboardEvent, type Ref, useId, useState } from 'react'
import { Input } from '@sharpening/core/components/input'
import { Textarea } from '@sharpening/core/components/textarea'
import { FOLDER_LIMIT, folderMetaFormSchema, type FolderMetaInput } from '@entities/rbms/folder/folder.schema'
import { useFolderFormError } from '@features/rbms/folder/use-folder-form-error'
import { isConfirmEnter } from '@shared/lib/keyboard'
import { DialogForm } from '@shared/ui/dialog-form'
import { FormField } from '@shared/ui/form-field'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

type FolderMetaFormProps = {
    nameRef: Ref<HTMLInputElement>
    initialValue: FolderMetaInput
    submitLabel: string
    isPending: boolean
    serverError?: string
    onSubmit: (value: FolderMetaInput) => void
}

type FieldErrors = Partial<Record<keyof FolderMetaInput, string>>

const DESCRIPTION_ROWS = 2
const LINE_BREAKS = /[\r\n]+/g

export const FolderMetaForm: FC<FolderMetaFormProps> = ({ nameRef, initialValue, submitLabel, isPending, serverError, onSubmit }) => {
    const [name, setName] = useState(initialValue.name)
    const [description, setDescription] = useState(initialValue.description)
    const [errors, setErrors] = useState<FieldErrors>({})

    const id = useId()
    const t = useTranslations('pages.folder.meta')
    const tUi = useTranslations('ui')
    const getFormError = useFolderFormError()

    const nameId = `${id}-name`
    const descriptionId = `${id}-description`
    const nameError = getFormError(errors.name)
    const descriptionError = getFormError(errors.description)

    const handleSubmit = () => {
        const { success, data, error } = folderMetaFormSchema.safeParse({ name, description })
        if (!success) {
            setErrors(Object.fromEntries(error.issues.map(({ path, message }) => [String(path[0]), message])))
            return
        }

        setErrors({})
        onSubmit(data)
    }

    const handleDescriptionChange = (event: ChangeEvent<HTMLTextAreaElement>) => setDescription(event.target.value.replace(LINE_BREAKS, ' '))

    const handleDescriptionKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
        if (event.key !== 'Enter' || event.shiftKey || !isConfirmEnter(event)) return

        event.preventDefault()
        event.currentTarget.form?.requestSubmit()
    }

    return (
        <DialogForm submitLabel={submitLabel} cancelLabel={tUi('cancel')} canSubmit isPending={isPending} onSubmit={handleSubmit}>
            <ScrollFrame contentClassName='flex flex-col gap-4 p-4'>
                <FormField
                    label={t('name')}
                    htmlFor={nameId}
                    hint={nameError ? undefined : t('nameHint', { max: FOLDER_LIMIT.NAME_MAX })}
                    error={nameError}>
                    <Input
                        ref={nameRef}
                        id={nameId}
                        autoComplete='off'
                        maxLength={FOLDER_LIMIT.NAME_MAX}
                        aria-invalid={nameError ? true : undefined}
                        aria-describedby={`${nameId}-${nameError ? 'error' : 'hint'}`}
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                    />
                </FormField>
                <FormField
                    label={t('description')}
                    htmlFor={descriptionId}
                    hint={descriptionError ? undefined : t('descriptionHint', { max: FOLDER_LIMIT.DESCRIPTION_MAX, length: description.length })}
                    error={descriptionError}>
                    <Textarea
                        id={descriptionId}
                        rows={DESCRIPTION_ROWS}
                        maxLength={FOLDER_LIMIT.DESCRIPTION_MAX}
                        aria-invalid={descriptionError ? true : undefined}
                        aria-describedby={`${descriptionId}-${descriptionError ? 'error' : 'hint'}`}
                        value={description}
                        onChange={handleDescriptionChange}
                        onKeyDown={handleDescriptionKeyDown}
                    />
                </FormField>
                {serverError ? (
                    <p role='alert' className='text-xs text-destructive'>
                        {serverError}
                    </p>
                ) : null}
            </ScrollFrame>
        </DialogForm>
    )
}
