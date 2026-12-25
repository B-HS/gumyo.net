import { type FC, Suspense } from 'react'
import { requireHubUser } from '@entities/auth/require-viewer.server'
import { FOLDER_PARAM } from '@shared/storage/constants/site'
import { StorageContent } from '@widgets/storage/workspace/storage-content'
import { WorkspaceSkeleton } from '@widgets/storage/workspace/workspace-skeleton'
import { createFolderHref, parseFolderParam } from '@widgets/storage/workspace-data/folder-href'

type StoragePageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> }

const StoragePage: FC<StoragePageProps> = async ({ searchParams }) => {
    const folderId = parseFolderParam((await searchParams)[FOLDER_PARAM])
    const { id } = await requireHubUser({ nextPath: createFolderHref(folderId) })

    return (
        <Suspense fallback={<WorkspaceSkeleton />}>
            <StorageContent userId={id} folderId={folderId} />
        </Suspense>
    )
}

export default StoragePage
