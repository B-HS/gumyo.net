import type { FC } from 'react'
import { readStorageTiers } from '@entities/gumyo/drive-admin/drive-admin.schema'
import { STORAGE_TIER_LABEL } from '@features/gumyo/drive-label/drive-label.constant'

export type StorageTierTextProps = { storageTiers: string }

/** Names of the places where a file is stored. A text without a known place is shown as it is. */
export const StorageTierText: FC<StorageTierTextProps> = ({ storageTiers }) => {
    const names = readStorageTiers(storageTiers).map((tier) => STORAGE_TIER_LABEL[tier])
    return <span className='whitespace-nowrap'>{names.length === 0 ? storageTiers : names.join(', ')}</span>
}
