import { comparePositions } from '@entities/memo/page/page-position'
import { isListed, isWithinFolder, type MemoPageMap } from '@entities/memo/page/page-tree'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { countDaysBetweenDateOnly, toDateOnly } from '@shared/lib/date-only'
import { hasTag } from '@entities/memo/tag/tag-name'
import type { MemoListView, MemoTagsView } from '@shared/memo/lib/memo-route'

/** `month` and `year` carry what the heading names: `2026-11` and `2025`. */
export type MemoSectionKey = 'pinned' | 'today' | 'yesterday' | 'week' | 'month' | `month:${string}` | `year:${string}`

export type MemoSection = { key: MemoSectionKey; pages: readonly MemoPage[] }

const WEEK_DAYS = 7
const MONTH_DAYS = 30
const YEAR_LENGTH = 4
const YEAR_MONTH_LENGTH = 7

const byEdit = (left: MemoPage, right: MemoPage) => comparePositions(right.updatedAt, left.updatedAt) || comparePositions(right.id, left.id)

const byDeletion = (left: MemoPage, right: MemoPage) =>
    comparePositions(right.trashedAt ?? '', left.trashedAt ?? '') || comparePositions(right.id, left.id)

const hasExpired = ({ expiresAt }: MemoPage) => expiresAt !== null && Date.parse(expiresAt) <= Date.now()

const isInTags = ({ tags }: MemoPage, { names, excluded, isAny }: MemoTagsView) => {
    if (excluded.some((name) => hasTag(tags, name))) return false
    if (names.length === 0) return tags.length > 0
    return isAny ? names.some((name) => hasTag(tags, name)) : names.every((name) => hasTag(tags, name))
}

/** The pages of a list. In the trash those are what was deleted itself, without what went there together with it and without what has expired. */
export const listPages = (pages: MemoPageMap, view: MemoListView) => {
    const all = [...pages.values()]
    if (view.type === 'trash') return all.filter((page) => page.id === page.trashRootId && !hasExpired(page)).toSorted(byDeletion)

    const isInView = (page: MemoPage) => {
        if (view.type === 'folder') return isWithinFolder(pages, page, view.folderId)
        return view.type === 'all' || isInTags(page, view)
    }

    return all.filter((page) => page.kind === 'page' && isListed(page) && isInView(page)).toSorted(byEdit)
}

export const listFavorites = (pages: MemoPageMap) =>
    [...pages.values()]
        .filter((page) => page.favoritePosition !== null && isListed(page))
        .toSorted((left, right) => comparePositions(left.favoritePosition ?? '', right.favoritePosition ?? '') || comparePositions(left.id, right.id))

/** The memos that this device keeps with their text: the favorites, the pinned ones and those edited last. */
export const listKeptPageIds = (pages: MemoPageMap, recentCount: number): readonly string[] => {
    const memos = listPages(pages, { type: 'all' })
    const favorites = listFavorites(pages).filter(({ kind }) => kind === 'page')
    return [...new Set([...favorites, ...memos.filter(({ isPinned }) => isPinned), ...memos.slice(0, recentCount)].map(({ id }) => id))]
}

const getSectionKey = ({ isPinned, updatedAt }: MemoPage, today: string): MemoSectionKey => {
    if (isPinned) return 'pinned'

    const day = toDateOnly(new Date(updatedAt))
    const age = countDaysBetweenDateOnly(day, today)
    if (age <= 0) return 'today'
    if (age === 1) return 'yesterday'
    if (age <= WEEK_DAYS) return 'week'
    if (age <= MONTH_DAYS) return 'month'

    const year = day.slice(0, YEAR_LENGTH)
    return year === today.slice(0, YEAR_LENGTH) ? `month:${day.slice(0, YEAR_MONTH_LENGTH)}` : `year:${year}`
}

/** Puts pages that are sorted by their last edit under headings, pinned ones first. `today` is the day in the time zone of the browser. */
export const groupPagesByDate = (pages: readonly MemoPage[], today: string): readonly MemoSection[] => {
    const sections = [...Map.groupBy(pages, (page) => getSectionKey(page, today))].map(([key, items]) => ({ key, pages: items }))
    return [...sections.filter(({ key }) => key === 'pinned'), ...sections.filter(({ key }) => key !== 'pinned')]
}

/** Keeps the first `limit` pages of all sections together. */
export const limitSections = (sections: readonly MemoSection[], limit: number): readonly MemoSection[] => {
    const [section, ...rest] = sections
    if (section === undefined || limit <= 0) return []
    return [{ ...section, pages: section.pages.slice(0, limit) }, ...limitSections(rest, limit - section.pages.length)]
}
