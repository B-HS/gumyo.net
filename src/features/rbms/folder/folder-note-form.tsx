'use client'

import { useTranslations } from 'next-intl'
import { type FC, type Ref, useId, useState } from 'react'
import { Input } from '@sharpening/core/components/input'
import { FOLDER_LIMIT, folderNoteFormSchema } from '@entities/rbms/folder/folder.schema'
import { useFolderFormError } from '@features/rbms/folder/use-folder-form-error'
import { DialogForm } from '@shared/ui/dialog-form'
import { FormField } from '@shared/ui/form-field'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

type FolderNoteFormProps = { noteRef: Ref<HTMLInputElement>; initialNote: string; onSubmit: (note: string) => void }

export const FolderNoteForm: FC<FolderNoteFormProps> = ({ noteRef, initialNote, onSubmit }) => {
    const [note, setNote] = useState(initialNote)
    const [errorCode, setErrorCode] = useState<string>()

    const noteId = useId()
    const t = useTranslations('pages.folder.note')
    const tUi = useTranslations('ui')
    const error = useFolderFormError()(errorCode)

    const handleSubmit = () => {
        const { success, data, error: failure } = folderNoteFormSchema.safeParse(note)
        if (success) onSubmit(data)
        else setErrorCode(failure.issues[0]?.message)
    }

    return (
        <DialogForm submitLabel={t('apply')} cancelLabel={tUi('cancel')} canSubmit onSubmit={handleSubmit}>
            <ScrollFrame contentClassName='p-4'>
                <FormField label={t('label')} htmlFor={noteId} hint={error ? undefined : t('hint', { max: FOLDER_LIMIT.NOTE_MAX })} error={error}>
                    <Input
                        ref={noteRef}
                        id={noteId}
                        autoComplete='off'
                        maxLength={FOLDER_LIMIT.NOTE_MAX}
                        aria-invalid={error ? true : undefined}
                        aria-describedby={`${noteId}-${error ? 'error' : 'hint'}`}
                        value={note}
                        onChange={(event) => setNote(event.target.value)}
                    />
                </FormField>
            </ScrollFrame>
        </DialogForm>
    )
}
