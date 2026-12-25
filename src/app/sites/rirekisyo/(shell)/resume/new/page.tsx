import { requireHubUser } from '@entities/auth/require-viewer.server'
import { DocumentCreateScreen } from '@widgets/rirekisyo/document-create/document-create-screen.client'

const HOME_PATH = '/'

const NewDocumentPage = async () => {
    await requireHubUser({ nextPath: HOME_PATH })

    return <DocumentCreateScreen />
}

export default NewDocumentPage
