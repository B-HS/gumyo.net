import { checkCondition, type MemoCondition } from '@entities/memo/filter/filter'
import { comparePositions } from '@entities/memo/page/page-position'
import { isListed, type MemoPageMap } from '@entities/memo/page/page-tree'
import type { MemoPage } from '@entities/memo/page/page.schema'

type SearchPagesOptions = { words: string; conditions: readonly MemoCondition[]; today: string; getName: (page: MemoPage) => string }

const byEdit = (left: MemoPage, right: MemoPage) => comparePositions(right.updatedAt, left.updatedAt)

/** Finds memos on this device by their title, their first words and their tags, those with a fitting title first. The hub also looks through the text. */
export const searchPages = (pages: MemoPageMap, { words, conditions, today, getName }: SearchPagesOptions): readonly MemoPage[] => {
    const terms = words.toLowerCase().split(' ').filter(Boolean)
    const isInTitle = (page: MemoPage) => terms.every((term) => getName(page).toLowerCase().includes(term))
    const isIn = (page: MemoPage) => {
        const text = [getName(page), page.snippet ?? '', ...page.tags].join(' ').toLowerCase()
        return terms.every((term) => text.includes(term))
    }

    const found = [...pages.values()].filter(
        (page) =>
            page.kind === 'page' && isListed(page) && conditions.every((condition) => checkCondition(page, condition, today) === true) && isIn(page),
    )
    return [...found.filter(isInTitle).toSorted(byEdit), ...found.filter((page) => !isInTitle(page)).toSorted(byEdit)]
}

/** Folders by their name. Without words there are none. */
export const searchFolders = (pages: MemoPageMap, words: string, getName: (page: MemoPage) => string): readonly MemoPage[] =>
    words === ''
        ? []
        : [...pages.values()].filter((page) => page.kind === 'folder' && isListed(page) && getName(page).toLowerCase().includes(words.toLowerCase()))
