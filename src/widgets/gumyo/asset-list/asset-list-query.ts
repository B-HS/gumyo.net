import { z } from 'zod'
import type { DriveKind, DriveSortField } from '@entities/drive/drive.type'
import { booleanParam, createEnumParam, pageParam, SORT_ORDERS, textParam } from '@shared/gumyo/lib/list-query'

export const ASSET_LIST_PATH = '/manage/drive/assets'

/** Longest search word that the hub accepts. */
export const ASSET_SEARCH_MAX_LENGTH = 100

export const ASSET_KINDS = ['image', 'document', 'video', 'audio', 'archive', 'other'] as const satisfies readonly DriveKind[]

const ASSET_SORT_FIELDS = ['created', 'updated', 'name', 'size'] as const satisfies readonly DriveSortField[]

/** Conditions in the address of the files of the visitor. */
export const assetListSchema = z.object({
    q: z.string().trim().min(1).max(ASSET_SEARCH_MAX_LENGTH).optional().catch(undefined),
    kind: createEnumParam(ASSET_KINDS),
    folderId: textParam,
    isPublic: booleanParam,
    sort: createEnumParam(ASSET_SORT_FIELDS),
    order: createEnumParam(SORT_ORDERS),
    page: pageParam,
})

export type AssetListAddress = z.output<typeof assetListSchema>

/** Request for the rows, without the previews that the table does not show. */
export const toAssetListQuery = (address: AssetListAddress) => ({ ...address, thumbnail: false })
