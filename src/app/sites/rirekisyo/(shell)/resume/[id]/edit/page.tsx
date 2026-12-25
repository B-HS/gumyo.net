import type { FC } from 'react'
import { requireHubUser } from '@entities/auth/require-viewer.server'
import { DocumentLoadError } from '@features/rirekisyo/document-load-error/document-load-error'
import { parsePositiveInt } from '@shared/lib/parse-positive-int'
import { DocumentEditScreen } from '@widgets/rirekisyo/document-edit/document-edit-screen.client'

const HOME_PATH = '/'

const EditDocumentPage: FC<PageProps<'/sites/rirekisyo/resume/[id]/edit'>> = async ({ params }) => {
    const documentId = parsePositiveInt((await params).id)
    await requireHubUser({ nextPath: HOME_PATH })

    return documentId === null ? <DocumentLoadError /> : <DocumentEditScreen documentId={documentId} />
}

export default EditDocumentPage
