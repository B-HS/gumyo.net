import type { MemoPageMap } from '@entities/memo/page/page-tree'
import { isListed } from '@entities/memo/page/page-tree'

export type MemoTag = { name: string; count: number }

/** Every tag that a memo has, those with the most memos first. Only the spelling of a tag that is met first is kept. */
export const listTags = (pages: MemoPageMap): readonly MemoTag[] => {
    const tags = new Map<string, MemoTag>()
    pages.forEach((page) => {
        if (page.kind !== 'page' || !isListed(page)) return
        page.tags.forEach((name) => {
            const key = name.toLowerCase()
            tags.set(key, { name: tags.get(key)?.name ?? name, count: (tags.get(key)?.count ?? 0) + 1 })
        })
    })
    return [...tags.values()].toSorted((left, right) => right.count - left.count || left.name.localeCompare(right.name))
}

export const countTaggedPages = (pages: MemoPageMap) =>
    [...pages.values()].filter((page) => page.kind === 'page' && isListed(page) && page.tags.length > 0).length
