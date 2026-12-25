import type { DriveFolder, DriveFolderContent } from '@entities/drive/drive.type'

type FolderNode = Pick<DriveFolder, 'id' | 'parentId'>

const collectFolderIds = (folders: readonly FolderNode[], rootIds: readonly string[]) => {
    const childrenByParentId = Map.groupBy(folders, ({ parentId }) => parentId)

    const collect = (knownIds: ReadonlySet<string>, parentIds: readonly string[]): ReadonlySet<string> => {
        const childIds = parentIds.flatMap((parentId) => childrenByParentId.get(parentId) ?? []).flatMap(({ id }) => (knownIds.has(id) ? [] : [id]))
        return childIds.length === 0 ? knownIds : collect(new Set([...knownIds, ...childIds]), childIds)
    }

    return collect(new Set(rootIds), rootIds)
}

/**
 * Lists the folders directly in one folder, in the given order.
 * @param folders - every folder of the visitor
 * @param parentId - `null` for the top level, which also gets the folders whose parent is not in the list
 */
export const listChildFolders = <Folder extends FolderNode>(folders: readonly Folder[], parentId: string | null) => {
    if (parentId !== null) return folders.filter((folder) => folder.parentId === parentId)

    const folderIds = new Set(folders.map(({ id }) => id))
    return folders.filter((folder) => folder.parentId === null || !folderIds.has(folder.parentId))
}

/** Lists the folders from the top level down to the given one. It is empty for the top level and for a folder that is not in the list. */
export const getFolderPath = <Folder extends FolderNode>(folders: readonly Folder[], folderId: string | null) => {
    const folderById = new Map(folders.map((folder) => [folder.id, folder]))

    const walkUp = (id: string | null, path: readonly Folder[]): readonly Folder[] => {
        const folder = id === null ? undefined : folderById.get(id)
        return folder === undefined || path.includes(folder) ? path : walkUp(folder.parentId, [folder, ...path])
    }

    return walkUp(folderId, [])
}

export const listFolderAndDescendantIds = (folders: readonly FolderNode[], folderId: string) => [...collectFolderIds(folders, [folderId])]

/** Adds up the given folders and everything below them. A folder that is reached twice counts once. */
export const sumFolderContents = (folders: readonly DriveFolderContent[], folderIds: readonly string[]) => {
    const includedIds = collectFolderIds(folders, folderIds)

    return folders
        .filter(({ id }) => includedIds.has(id))
        .reduce(
            (sum, { assetCount, sizeBytes }) => ({
                folderCount: sum.folderCount + 1,
                assetCount: sum.assetCount + assetCount,
                sizeBytes: sum.sizeBytes + sizeBytes,
            }),
            { folderCount: 0, assetCount: 0, sizeBytes: 0 },
        )
}
