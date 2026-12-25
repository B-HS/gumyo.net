'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { type FC, useEffect, useEffectEvent, useState } from 'react'
import { useForm, useFormState } from 'react-hook-form'
import { toast } from 'sonner'
import { japaneseResumeQueryOptions } from '@entities/japanese-resume/japanese-resume.query'
import type { JapaneseResumeDocument } from '@entities/japanese-resume/japanese-resume.schema'
import { DOCUMENT_SETTING_FIELDS } from '@entities/rirekisyo/document/create-document-saver'
import { DocumentConflictError } from '@entities/rirekisyo/document/document-conflict-error'
import {
    documentFormSchema,
    type DocumentFormValues,
    toDocumentCreateInput,
    toDocumentFormValues,
} from '@entities/rirekisyo/document/document-form.schema'
import { useUpdateDocument } from '@entities/rirekisyo/document/document.query'
import { DocumentForm } from '@features/rirekisyo/document-form/document-form'
import { RIREKISYO_MESSAGES } from '@shared/rirekisyo/messages/ja'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'

type DocumentEditProps = { document: JapaneseResumeDocument }

const { update, conflict: conflictLabels } = RIREKISYO_MESSAGES.form

/**
 * Edits a stored document. The form keeps the `revision` its input started from, so a save over a newer version asks before it overwrites.
 * The title and the visibility are sent only when they were changed here, because the hub does not notice when they change elsewhere.
 * A newer `document` replaces the input only while nothing is typed. What is typed during a save stays and counts as unsaved.
 */
export const DocumentEdit: FC<DocumentEditProps> = ({ document }) => {
    const [conflict, setConflict] = useState<JapaneseResumeDocument | null>(null)

    const queryClient = useQueryClient()
    const form = useForm<DocumentFormValues>({ resolver: zodResolver(documentFormSchema), defaultValues: toDocumentFormValues(document) })
    const { control, getValues, reset, setValue } = form
    const { isDirty, dirtyFields } = useFormState({ control })
    const { mutateAsync } = useUpdateDocument(document.id)

    const rebase = (values: DocumentFormValues, revision: string) => {
        const latest = queryClient.getQueryData(japaneseResumeQueryOptions(document.id).queryKey)
        const { title, isPublic } = latest?.revision === revision ? latest : values
        const current = getValues()

        reset({ ...values, title, isPublic, revision }, { keepValues: true })
        setValue('title', current.title === values.title ? title : current.title, { shouldDirty: true })
        setValue('isPublic', current.isPublic === values.isPublic ? isPublic : current.isPublic, { shouldDirty: true })
        setValue('revision', revision, { shouldDirty: true })
    }

    const handleFailure = (error: unknown) => {
        if (!(error instanceof DocumentConflictError)) return
        if (isDirty) setConflict(error.latest)
        else toast.error(RIREKISYO_MESSAGES.document.changedElsewhere)
    }

    const save = async (values: DocumentFormValues, revision = values.revision) => {
        const changedSettings = DOCUMENT_SETTING_FIELDS.filter((name) => dirtyFields[name])
        const saved = await mutateAsync({ document: toDocumentCreateInput(values), changedSettings, revision }).catch(handleFailure)
        if (saved === undefined) return false

        rebase(values, saved.revision)
        return true
    }

    const handleSubmit = async (values: DocumentFormValues) => {
        await save(values)
    }

    const adoptLatest = useEffectEvent(() => {
        const { title, isPublic, revision } = getValues()
        const isSame = document.revision === revision && document.title === title && document.isPublic === isPublic
        if (!isDirty && !isSame) reset(toDocumentFormValues(document))
    })

    useEffect(() => adoptLatest(), [document])

    return (
        <>
            <DocumentForm form={form} submitLabel={update} onSubmit={handleSubmit} />
            <ConfirmDialog
                open={conflict !== null}
                onOpenChange={(isOpen) => !isOpen && setConflict(null)}
                title={conflictLabels.title}
                description={conflictLabels.description}
                cancelLabel={conflictLabels.cancel}
                confirmLabel={conflictLabels.confirm}
                onConfirm={() => save(getValues(), conflict?.revision)}
            />
        </>
    )
}
