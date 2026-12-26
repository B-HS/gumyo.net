import type { FolderItem } from '@entities/rbms/folder/folder.schema'
import type { TableSnapshot } from '@entities/rbms/table-snapshot/table-snapshot.schema'
import { createLevelLabels } from '@widgets/rbms/folder/folder-draft'

/** The level of every chart that has been looked up, or `null` for one that is in no table. */
export type FolderLevelLabels = Readonly<Record<string, string | null>>

/** Looks up the levels of some charts, so that a page with their levels does not have to carry the whole table. */
export const pickLevelLabels = (items: readonly Pick<FolderItem, 'md5'>[], table: TableSnapshot): FolderLevelLabels => {
    const labels = createLevelLabels(table)
    return Object.fromEntries(items.map(({ md5 }) => [md5, labels.get(md5) ?? null]))
}
