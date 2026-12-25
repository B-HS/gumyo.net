'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { createJapaneseResume, deleteJapaneseResume } from '@entities/japanese-resume/japanese-resume.api'
import { japaneseResumeQueryOptions } from '@entities/japanese-resume/japanese-resume.query'
import { createDocumentSaver, type DocumentSaveInput } from '@entities/rirekisyo/document/create-document-saver'
import { DocumentConflictError } from '@entities/rirekisyo/document/document-conflict-error'
import { useToastMutation } from '@shared/hooks/use-toast-mutation'
import { QUERY_KEY } from '@shared/query/query-key'
import { getDocumentErrorMessage } from '@shared/rirekisyo/lib/get-document-error-message'
import { RIREKISYO_MESSAGES } from '@shared/rirekisyo/messages/ja'

const { created, updated, deleted } = RIREKISYO_MESSAGES.document
const DOCUMENT_QUERY_KEYS = [QUERY_KEY.JAPANESE_RESUME.ALL]

/** Creates a document, tells the visitor and then calls `onCreated` with its number. */
export const useCreateDocument = ({ onCreated }: { onCreated: (id: number) => void }) =>
    useToastMutation({
        mutationFn: createJapaneseResume,
        invalidate: DOCUMENT_QUERY_KEYS,
        successMessage: created,
        toErrorMessage: getDocumentErrorMessage,
        onSuccess: ({ id }) => onCreated(id),
    })

/**
 * Saves changes one after another. The next change has to send the `revision` that this one returns.
 * A `DocumentConflictError` shows no toast, because the screen has to ask what to do.
 */
export const useUpdateDocument = (id: number) => {
    const [save] = useState(() => createDocumentSaver(id))
    const queryClient = useQueryClient()

    return useToastMutation({
        mutationFn: (input: DocumentSaveInput) =>
            save(input).catch((error: unknown) => {
                if (error instanceof DocumentConflictError) queryClient.setQueryData(japaneseResumeQueryOptions(id).queryKey, error.latest)
                throw error
            }),
        invalidate: DOCUMENT_QUERY_KEYS,
        scope: { id: `japanese-resume-${id}` },
        successMessage: updated,
        toErrorMessage: (error) => (error instanceof DocumentConflictError ? undefined : getDocumentErrorMessage(error)),
    })
}

/** Deletes a document and calls `onDeleted`. The deleted one is not read again until a screen asks for it. */
export const useDeleteDocument = ({ onDeleted }: { onDeleted: (id: number) => void }) => {
    const queryClient = useQueryClient()

    return useToastMutation({
        mutationFn: (id: number) => deleteJapaneseResume(id),
        invalidate: [QUERY_KEY.JAPANESE_RESUME.LIST, QUERY_KEY.JAPANESE_RESUME.CONTENTS],
        successMessage: deleted,
        toErrorMessage: getDocumentErrorMessage,
        onSuccess: (_result, id) => {
            void queryClient.invalidateQueries({ queryKey: QUERY_KEY.JAPANESE_RESUME.DETAIL(id), refetchType: 'none' })
            onDeleted(id)
        },
    })
}
