import type { FC } from 'react'
import '@app/sites/rirekisyo/document-paper.css'
import { requireHubUser } from '@entities/auth/require-viewer.server'
import { DocumentLoadError } from '@features/rirekisyo/document-load-error/document-load-error'
import { parsePositiveInt } from '@shared/lib/parse-positive-int'
import { DocumentView } from '@widgets/rirekisyo/document-view/document-view.client'

const HOME_PATH = '/'

const DocumentPage: FC<PageProps<'/sites/rirekisyo/resume/[id]'>> = async ({ params }) => {
    const documentId = parsePositiveInt((await params).id)
    await requireHubUser({ nextPath: HOME_PATH })

    return documentId === null ? <DocumentLoadError /> : <DocumentView documentId={documentId} />
}

export default DocumentPage
