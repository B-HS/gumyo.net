'use client'

import type { FC } from 'react'
import { getListOrder, isGallery } from '@entities/memo/page/page-order'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { useMemoCommands } from '@features/memo/memo-commands/use-memo-commands'
import { useMemoSettings } from '@features/memo/memo-store/use-memo-settings'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { SortMenu } from '@features/memo/sort-menu/sort-menu'

/** The order of a folder, or without one that of every list that has none of its own. */
export const ListOrderMenu: FC<{ folder: MemoPage | null }> = ({ folder }) => {
    const { settings } = useMemoState()
    const { changeSettings } = useMemoSettings()
    const { changeStyle } = useMemoCommands()
    const order = getListOrder(folder, settings)

    if (folder === null)
        return (
            <SortMenu
                order={order}
                onFieldChange={({ field }) => changeSettings({ defaultSort: field })}
                onGroupedChange={(groupsLists) => changeSettings({ client: { groupsLists } })}
                isGallery={isGallery(folder, settings)}
                onGalleryChange={(showsGallery) => changeSettings({ client: { showsGallery } })}
            />
        )

    const hasOwnOrder = folder.style?.sort !== undefined || folder.style?.groupsByDate !== undefined

    return (
        <SortMenu
            order={order}
            onFieldChange={(sort) => changeStyle(folder, { sort })}
            onDirectionChange={(sort) => changeStyle(folder, { sort })}
            onGroupedChange={(groupsByDate) => changeStyle(folder, { groupsByDate })}
            isGallery={isGallery(folder, settings)}
            onGalleryChange={(isOn) => changeStyle(folder, { isGallery: isOn || undefined })}
            onReset={hasOwnOrder ? () => changeStyle(folder, { sort: undefined, groupsByDate: undefined }) : undefined}
        />
    )
}
