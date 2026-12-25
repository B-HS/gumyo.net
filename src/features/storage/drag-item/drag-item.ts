import { z } from 'zod'
import { listFolderAndDescendantIds } from '@entities/drive/drive.folder'
import { type DriveFolderContent, type DriveItem, driveAssetSchema, driveFolderSchema } from '@entities/drive/drive.type'

type DropPlace = 'tree' | 'path' | 'content'

const HOME_DROP_ID = 'home'

const draggedDataSchema = z.object({
    items: z.array(
        z.discriminatedUnion('kind', [
            z.object({ kind: z.literal('folder'), data: driveFolderSchema }),
            z.object({ kind: z.literal('asset'), data: driveAssetSchema }),
        ]),
    ),
})

const dropDataSchema = z.object({ folderId: z.string().nullable() })

/** Names a place to drop on. The same folder can be in the tree, in the path and in the content at once. */
export const createDropId = (place: DropPlace, folderId: string | null) => `${place}:${folderId ?? HOME_DROP_ID}`

/** Reads `{ items }` from the data of a dragged element. */
export const readDraggedItems = (data: unknown): readonly DriveItem[] | null => draggedDataSchema.safeParse(data).data?.items ?? null

/** Reads `{ folderId }` from the data of a place to drop on. `null` as the `folderId` is the top level. */
export const readDropFolder = (data: unknown) => dropDataSchema.safeParse(data).data ?? null

/** Refuses the folder that already holds all of the items, a moved folder itself and everything inside it. */
export const canDropItems = (items: readonly DriveItem[], folderId: string | null, folders: readonly DriveFolderContent[]) => {
    const isInPlace = items.every(({ kind, data }) => (kind === 'folder' ? data.parentId : data.folderId) === folderId)
    if (isInPlace) return false

    return folderId === null || !items.some(({ kind, data }) => kind === 'folder' && listFolderAndDescendantIds(folders, data.id).includes(folderId))
}
