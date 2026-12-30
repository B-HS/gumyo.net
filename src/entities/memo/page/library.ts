import type { MemoPage } from '@entities/memo/page/page.schema'
import { comparePositions } from '@entities/memo/page/page-position'
import { findPlaceOf, isDatabase, isFolder, isListed, isMemo, type MemoPageMap } from '@entities/memo/page/page-tree'
import type { MemoLibrary } from '@shared/memo/lib/memo-route'

export type LibraryRow = { page: MemoPage; name: string; place: MemoPage | null; placeName: string }

const COLLATOR = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })

/** What the first press on a column gives: letters from the first one, and times from the newest. */
const isTextSort = (sort: MemoLibrary['sort']) => sort === 'title' || sort === 'folder'

export const isAscending = ({ sort, isReversed }: Pick<MemoLibrary, 'sort' | 'isReversed'>) => isTextSort(sort) !== isReversed

/** Everything of the user and of those who share with them, without the rows of databases, which belong to their database. */
export const listLibrary = (pages: MemoPageMap, library: MemoLibrary, getName: (page: MemoPage) => string): readonly LibraryRow[] => {
    const words = library.words.trim().toLowerCase()
    const isOfKind = (page: MemoPage) => (library.kind === 'all' ? isMemo(page) || isFolder(page) || isDatabase(page) : page.kind === library.kind)

    const compare = (left: LibraryRow, right: LibraryRow) => {
        if (library.sort === 'title') return COLLATOR.compare(left.name, right.name)
        if (library.sort === 'folder') return COLLATOR.compare(left.placeName, right.placeName) || COLLATOR.compare(left.name, right.name)
        const field = library.sort === 'createdAt' ? 'createdAt' : 'updatedAt'
        return comparePositions(left.page[field], right.page[field])
    }

    const sign = isAscending(library) ? 1 : -1
    return [...pages.values()]
        .filter((page) => isListed(page) && page.sourceId === null && isOfKind(page))
        .map((page) => {
            const place = findPlaceOf(pages, page)
            return { page, name: getName(page), place, placeName: place === null ? '' : getName(place) }
        })
        .filter(({ page, name }) => words === '' || [name, ...page.tags].some((text) => text.toLowerCase().includes(words)))
        .toSorted((left, right) => sign * compare(left, right) || comparePositions(left.page.id, right.page.id))
}
