'use client'

import { useQuery } from '@tanstack/react-query'
import type { FC } from 'react'
import { japaneseResumeQueryOptions } from '@entities/japanese-resume/japanese-resume.query'
import { DocumentLoadError } from '@features/rirekisyo/document-load-error/document-load-error'
import { DocumentLoading } from '@features/rirekisyo/document-loading/document-loading'
import { isNotFoundError } from '@shared/api/api-error'
import { getDocumentErrorMessage } from '@shared/rirekisyo/lib/get-document-error-message'
import { DocumentEdit } from '@widgets/rirekisyo/document-edit/document-edit.client'

type DocumentEditScreenProps = { documentId: number }

export const DocumentEditScreen: FC<DocumentEditScreenProps> = ({ documentId }) => {
    const { data: document, error, isFetching, refetch } = useQuery(japaneseResumeQueryOptions(documentId))

    if (document !== undefined) return <DocumentEdit key={documentId} document={document} />
    if (error === null) return <DocumentLoading />
    if (isNotFoundError(error)) return <DocumentLoadError />

    return <DocumentLoadError description={getDocumentErrorMessage(error)} isRetrying={isFetching} onRetry={() => refetch()} />
}
