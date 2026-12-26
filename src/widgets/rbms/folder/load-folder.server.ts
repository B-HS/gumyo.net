import 'server-only'
import type { QueryClient } from '@tanstack/react-query'
import { folderQueryOptions } from '@entities/rbms/folder/folder.query-options'
import { tableSnapshotQueryOptions } from '@entities/rbms/table-snapshot/table-snapshot.query-options'
import { isApiError } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { getQueryClient } from '@shared/query/query-client'
import { fetchRbmsAsViewer, fetchRbmsCatalog } from '@shared/rbms/api/rbms-server-request'
import { FOLDER_TABLE_ID } from '@widgets/rbms/folder/folder-table.constant'
import { type FolderLevelLabels, pickLevelLabels } from '@widgets/rbms/folder/pick-level-labels'

const NO_LABELS: FolderLevelLabels = {}

/**
 * Reads a folder into `queryClient` and returns the levels of its charts, or `null` when the player has no such folder.
 * What could not be read is left out, and the browser asks for it again.
 */
export const loadFolder = async (queryClient: QueryClient, folderId: string) => {
    const [folder, table] = await Promise.allSettled([
        queryClient.fetchQuery(folderQueryOptions(folderId, fetchRbmsAsViewer)),
        getQueryClient().fetchQuery(tableSnapshotQueryOptions(FOLDER_TABLE_ID, fetchRbmsCatalog)),
    ])

    if (folder.status === 'rejected') return isApiError(folder.reason) && folder.reason.status === HTTP_STATUS.NOT_FOUND ? null : NO_LABELS
    return table.status === 'fulfilled' ? pickLevelLabels(folder.value.items, table.value) : NO_LABELS
}
