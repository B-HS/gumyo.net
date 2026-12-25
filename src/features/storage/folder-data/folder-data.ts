import { getFolderPath } from '@entities/drive/drive.folder'
import type { DriveFolder, DriveFolderContent, DriveSortField, DriveSortOrder } from '@entities/drive/drive.type'

type FolderComparator = (left: DriveFolderContent, right: DriveFolderContent) => number

/** Sorts folders like the files next to them. The size of a folder is not shown, so sorting by size uses the name. */
export const sortFolders = (folders: readonly DriveFolderContent[], sortField: DriveSortField, sortOrder: DriveSortOrder, locale: string) => {
    const compareNames: FolderComparator = (left, right) => left.name.localeCompare(right.name, locale)
    const comparators: Record<DriveSortField, FolderComparator> = {
        name: compareNames,
        size: compareNames,
        created: (left, right) => Date.parse(left.createdAt) - Date.parse(right.createdAt),
        updated: (left, right) => Date.parse(left.updatedAt) - Date.parse(right.updatedAt),
    }
    const compare = comparators[sortField]

    return folders.toSorted((left, right) => (sortOrder === 'asc' ? compare(left, right) : compare(right, left)))
}

/**
 * Finds the folder to show after a deletion: the given folder when it is still there, or else the nearest one above it that is.
 * @param folders - every folder of the visitor from before the deletion
 */
export const findSurvivingFolderId = (
    folders: readonly Pick<DriveFolder, 'id' | 'parentId'>[],
    deletedIds: readonly string[],
    folderId: string | null,
) => {
    const pathIds = getFolderPath(folders, folderId).map(({ id }) => id)
    const deletedIndex = pathIds.findIndex((id) => deletedIds.includes(id))
    if (deletedIndex !== -1) return pathIds[deletedIndex - 1] ?? null

    return folderId !== null && deletedIds.includes(folderId) ? null : folderId
}
