import { comparePositions } from '@entities/memo/page/page-position'
import type { MemoPage, MemoSort } from '@entities/memo/page/page.schema'
import type { MemoSettings, MemoSortField } from '@entities/memo/settings/settings.schema'

export type MemoListOrder = { sort: MemoSort; isGrouped: boolean }

const DIRECTIONS = { editedAt: 'desc', createdAt: 'desc', title: 'asc' } as const satisfies Record<MemoSortField, MemoSort['direction']>
const TITLE_COLLATOR = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })

/** The direction that a user expects of a field: the newest first, and titles from the first letter. */
export const createSort = (field: MemoSortField): MemoSort => ({ field, direction: DIRECTIONS[field] })

/** How a list is shown: as its folder says, and otherwise as the settings do. The app groups lists by date until the user turns it off. */
export const getListOrder = (folder: MemoPage | null, { defaultSort, client }: MemoSettings): MemoListOrder => ({
    sort: folder?.style?.sort ?? createSort(defaultSort),
    isGrouped: folder?.style?.groupsByDate ?? client.groupsLists ?? true,
})

/** The day that a sorted list goes by. A list of titles still shows when they were edited. */
export const getSortedTime = (page: MemoPage, { field }: MemoSort) => (field === 'createdAt' ? page.createdAt : page.updatedAt)

export const sortPages = (pages: readonly MemoPage[], sort: MemoSort, getName: (page: MemoPage) => string): readonly MemoPage[] => {
    const sign = sort.direction === 'asc' ? 1 : -1
    const compare = (left: MemoPage, right: MemoPage) =>
        sort.field === 'title'
            ? TITLE_COLLATOR.compare(getName(left), getName(right))
            : comparePositions(getSortedTime(left, sort), getSortedTime(right, sort))

    return pages.toSorted((left, right) => sign * (compare(left, right) || comparePositions(left.id, right.id)))
}

/** Whether a list shows cards. A folder keeps it for itself, and the settings have it for every other list. */
export const isGallery = (folder: MemoPage | null, { client }: MemoSettings) =>
    folder === null ? client.showsGallery === true : folder.style?.isGallery === true
