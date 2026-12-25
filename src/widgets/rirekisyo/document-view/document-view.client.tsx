'use client'

import { useQuery } from '@tanstack/react-query'
import type { FC } from 'react'
import { japaneseResumeQueryOptions } from '@entities/japanese-resume/japanese-resume.query'
import { CvPaper } from '@features/rirekisyo/cv-paper/cv-paper'
import { DocumentLoadError } from '@features/rirekisyo/document-load-error/document-load-error'
import { DocumentLoading } from '@features/rirekisyo/document-loading/document-loading'
import { DocumentToolbar } from '@features/rirekisyo/document-toolbar/document-toolbar'
import { ResumePaper } from '@features/rirekisyo/resume-paper/resume-paper'
import { isApiError } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { useToday } from '@shared/hooks/use-today'
import { fromDateOnly } from '@shared/lib/date-only'
import { usePrintDocumentTitle } from '@shared/rirekisyo/hooks/use-print-document-title'
import { getDocumentErrorMessage } from '@shared/rirekisyo/lib/get-document-error-message'

type DocumentViewProps = { documentId: number }

/** The content is read in the browser, because a photo in it would be sent twice with the HTML. The dates follow the day of the visitor. */
export const DocumentView: FC<DocumentViewProps> = ({ documentId }) => {
    const { data: resume, error, isFetching, refetch } = useQuery(japaneseResumeQueryOptions(documentId))
    const today = fromDateOnly(useToday())
    usePrintDocumentTitle(resume)

    if (resume !== undefined && today !== undefined)
        return (
            <div className='p-4 print:p-0'>
                <DocumentToolbar editHref={`/resume/${documentId}/edit`} />
                {resume.type === 'resume' ? <ResumePaper content={resume.data} today={today} /> : <CvPaper content={resume.data} today={today} />}
            </div>
        )

    if (error === null) return <DocumentLoading />
    if (isApiError(error) && error.status === HTTP_STATUS.NOT_FOUND) return <DocumentLoadError />

    return <DocumentLoadError description={getDocumentErrorMessage(error)} isRetrying={isFetching} onRetry={() => refetch()} />
}
