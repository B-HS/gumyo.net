import { isSharedRoot } from '@entities/memo/access/page-rights'
import { createFilterTest } from '@entities/memo/filter/filter'
import type { MemoCalendar } from '@entities/memo/filter/memo-calendar.type'
import type { MemoFilter } from '@entities/memo/filter/filter.schema'
import { getSortedTime, type MemoListOrder } from '@entities/memo/page/page-order'
import { comparePositions } from '@entities/memo/page/page-position'
import { isListed, isMemo, isMemoTemplate, isOwn, isWithinFolder, listWayUp, type MemoPageMap } from '@entities/memo/page/page-tree'
import type { MemoPage, MemoSort } from '@entities/memo/page/page.schema'
import { countDaysBetweenDateOnly, toDateOnly } from '@shared/lib/date-only'
import { hasTag } from '@entities/memo/tag/tag-name'
import type { MemoPagesView, MemoTagsView } from '@shared/memo/lib/memo-route'

/** `month` and `year` carry what the heading names: `2026-11` and `2025`. `others` are all that are not pinned, where nothing is grouped. */
export type MemoSectionKey = 'pinned' | 'others' | 'today' | 'yesterday' | 'week' | 'month' | `month:${string}` | `year:${string}`

export type MemoSection = { key: MemoSectionKey; pages: readonly MemoPage[] }

const WEEK_DAYS = 7
const MONTH_DAYS = 30
const YEAR_LENGTH = 4
const YEAR_MONTH_LENGTH = 7

const byEdit = (left: MemoPage, right: MemoPage) => comparePositions(right.updatedAt, left.updatedAt) || comparePositions(right.id, left.id)

const byDeletion = (left: MemoPage, right: MemoPage) =>
    comparePositions(right.trashedAt ?? '', left.trashedAt ?? '') || comparePositions(right.id, left.id)

const byArchiving = (left: MemoPage, right: MemoPage) =>
    comparePositions(right.archivedAt ?? '', left.archivedAt ?? '') || comparePositions(right.id, left.id)

const hasExpired = ({ expiresAt }: MemoPage) => expiresAt !== null && Date.parse(expiresAt) <= Date.now()

const isInTags = ({ tags }: MemoPage, { names, excluded, isAny }: MemoTagsView) => {
    if (excluded.some((name) => hasTag(tags, name))) return false
    if (names.length === 0) return tags.length > 0
    return isAny ? names.some((name) => hasTag(tags, name)) : names.every((name) => hasTag(tags, name))
}

/** What was put into the archive itself, without what went there together with it. */
const isArchiveRoot = (pages: MemoPageMap, { archivedAt, trashedAt, parentId }: MemoPage) =>
    archivedAt !== null && trashedAt === null && (parentId === null || pages.get(parentId)?.archivedAt !== archivedAt)

/** What was deleted itself. The trash of somebody else is not for the user, although the page was. */
const isTrashRoot = (page: MemoPage) => page.id === page.trashRootId && isOwn(page)

/** What the trash still holds although nobody sees it there. It takes up space until the trash is emptied. */
export const countExpired = (pages: MemoPageMap) => [...pages.values()].filter((page) => isTrashRoot(page) && hasExpired(page)).length

/** The pages of a list. In the trash those are what was deleted itself, without what went there together with it and without what has expired. */
export const listPages = (pages: MemoPageMap, view: MemoPagesView) => {
    const all = [...pages.values()]
    if (view.type === 'trash') return all.filter((page) => isTrashRoot(page) && !hasExpired(page)).toSorted(byDeletion)
    if (view.type === 'archive') return all.filter((page) => isArchiveRoot(pages, page)).toSorted(byArchiving)

    if (view.type === 'templates') return all.filter((page) => isMemoTemplate(page) && isOwn(page)).toSorted(byEdit)
    if (view.type === 'publications') return all.filter((page) => page.isPublished && isOwn(page) && page.trashedAt === null).toSorted(byEdit)
    if (view.type === 'shared') return all.filter((page) => isSharedRoot(page) && isListed(page)).toSorted(byEdit)

    const isInView = (page: MemoPage) => {
        if (view.type === 'folder') return isWithinFolder(pages, page, view.folderId)
        return view.type === 'all' || isInTags(page, view)
    }

    const isOfView = view.type === 'tags' ? ({ kind }: MemoPage) => kind === 'page' : isMemo
    return all.filter((page) => isOfView(page) && isListed(page) && isInView(page)).toSorted(byEdit)
}

/** The memos of the user that fit the conditions of a smart folder. `isCertain` is false when the hub has to be asked, because a condition is about what this device does not know. */
export const listFilteredPages = (pages: MemoPageMap, filter: MemoFilter, calendar: MemoCalendar) => {
    const fits = createFilterTest(filter, calendar)
    const tested = [...pages.values()]
        .filter((page) => page.kind === 'page' && isListed(page) && isOwn(page))
        .map((page) => ({ page, isFitting: fits(page) }))
    return {
        pages: tested.filter(({ isFitting }) => isFitting === true).map(({ page }) => page),
        isCertain: tested.every(({ isFitting }) => isFitting !== null),
    }
}

export const listFavorites = (pages: MemoPageMap) =>
    [...pages.values()]
        .filter((page) => page.favoritePosition !== null && isListed(page))
        .toSorted((left, right) => comparePositions(left.favoritePosition ?? '', right.favoritePosition ?? '') || comparePositions(left.id, right.id))

/** The memos that the user wants on this device, those in the chosen folders and databases included. */
export const listChosenPages = (pages: MemoPageMap, chosenIds: readonly string[]) =>
    chosenIds.length === 0
        ? []
        : [...pages.values()].filter(
              (page) => page.kind === 'page' && isListed(page) && listWayUp(pages, page.id).some(({ id }) => chosenIds.includes(id)),
          )

/** The memos that this device keeps with their text: those that the user wants there, the favorites, the pinned ones and those edited last. */
export const listKeptPageIds = (pages: MemoPageMap, recentCount: number, chosenIds: readonly string[] = []): readonly string[] => {
    const memos = [...pages.values()].filter((page) => page.kind === 'page' && isListed(page)).toSorted(byEdit)
    const favorites = listFavorites(pages).filter(({ kind }) => kind === 'page')
    return [
        ...new Set(
            [...listChosenPages(pages, chosenIds), ...favorites, ...memos.filter(({ isPinned }) => isPinned), ...memos.slice(0, recentCount)].map(
                ({ id }) => id,
            ),
        ),
    ]
}

const getSectionKey = (page: MemoPage, today: string, sort: MemoSort): MemoSectionKey => {
    const day = toDateOnly(new Date(getSortedTime(page, sort)))
    const age = countDaysBetweenDateOnly(day, today)
    if (age <= 0) return 'today'
    if (age === 1) return 'yesterday'
    if (age <= WEEK_DAYS) return 'week'
    if (age <= MONTH_DAYS) return 'month'

    const year = day.slice(0, YEAR_LENGTH)
    return year === today.slice(0, YEAR_LENGTH) ? `month:${day.slice(0, YEAR_MONTH_LENGTH)}` : `year:${year}`
}

/** Puts sorted pages under headings, pinned ones first. Titles have no dates to group by. `today` is the day in the time zone of the browser. */
export const groupPages = (pages: readonly MemoPage[], today: string, { sort, isGrouped }: MemoListOrder): readonly MemoSection[] => {
    const hasDates = isGrouped && sort.field !== 'title'
    const getKey = (page: MemoPage) => {
        if (page.isPinned) return 'pinned'
        return hasDates ? getSectionKey(page, today, sort) : 'others'
    }
    const sections = [...Map.groupBy(pages, getKey)].map(([key, items]) => ({ key, pages: items }))
    return [...sections.filter(({ key }) => key === 'pinned'), ...sections.filter(({ key }) => key !== 'pinned')]
}

/** Keeps the first `limit` pages of all sections together. */
export const limitSections = (sections: readonly MemoSection[], limit: number): readonly MemoSection[] => {
    const [section, ...rest] = sections
    if (section === undefined || limit <= 0) return []
    return [{ ...section, pages: section.pages.slice(0, limit) }, ...limitSections(rest, limit - section.pages.length)]
}
