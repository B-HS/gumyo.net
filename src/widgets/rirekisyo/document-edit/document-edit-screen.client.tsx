'use client'

import { useQuery } from '@tanstack/react-query'
import type { FC } from 'react'
import { japaneseResumeQueryOptions } from '@entities/japanese-resume/japanese-resume.query'
import { DocumentLoadError } from '@features/rirekisyo/document-load-error/document-load-error'
import { DocumentLoading } from '@features/rirekisyo/document-loading/document-loading'
import { isApiError } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { getDocumentErrorMessage } from '@shared/rirekisyo/lib/get-document-error-message'
import { DocumentEdit } from '@widgets/rirekisyo/document-edit/document-edit.client'

type DocumentEditScreenProps = { documentId: number }

export const DocumentEditScreen: FC<DocumentEditScreenProps> = ({ documentId }) => {
    const { data: document, error, isFetching, refetch } = useQuery(japaneseResumeQueryOptions(documentId))

    if (document !== undefined) return <DocumentEdit key={documentId} document={document} />
    if (error === null) return <DocumentLoading />
    if (isApiError(error) && error.status === HTTP_STATUS.NOT_FOUND) return <DocumentLoadError />

    return <DocumentLoadError description={getDocumentErrorMessage(error)} isRetrying={isFetching} onRetry={() => refetch()} />
}
