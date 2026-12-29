'use client'

import { useTranslations } from 'next-intl'
import { type AskRange, EVERYWHERE, toRangeKey } from '@entities/memo/ask/ask-scope'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { createFolderRows, groupFoldersByParent, listWayUp } from '@entities/memo/page/page-tree'
import { listTags } from '@entities/memo/tag/tag-list'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'

type RangeOption = { key: string; label: string; range: AskRange }

/** What the user can ask about: everything, the open memo, a folder or a tag. `chosen` is there as well when it is something else. */
export const useRanges = (currentPage: MemoPage | null, chosen: AskRange | null): readonly RangeOption[] => {
    const t = useTranslations('memo')
    const { pages } = useMemoState()
    const getName = usePageName()

    const getPageName = (pageId: string) => {
        const page = pages.get(pageId)
        return page === undefined ? t('askRangeGone') : getName(page)
    }
    const getLabel = (range: AskRange) => {
        if (range.type === 'all') return t('allMemos')
        if (range.type === 'tag') return `#${range.name}`
        if (range.type === 'page') return range.pageId === currentPage?.id ? t('askRangeCurrent') : getPageName(range.pageId)
        return listWayUp(pages, range.folderId).toReversed().map(getName).join(' / ') || t('askRangeGone')
    }

    const ranges: readonly AskRange[] = [
        EVERYWHERE,
        ...(currentPage === null ? [] : [{ type: 'page', pageId: currentPage.id } as const]),
        ...createFolderRows(groupFoldersByParent(pages), () => true).map(({ folder }) => ({ type: 'folder', folderId: folder.id }) as const),
        ...listTags(pages).map(({ name }) => ({ type: 'tag', name }) as const),
    ]
    const options = ranges.map((range) => ({ key: toRangeKey(range), label: getLabel(range), range }))
    const isKnown = chosen === null || options.some(({ key }) => key === toRangeKey(chosen))
    return isKnown ? options : [...options, { key: toRangeKey(chosen), label: getLabel(chosen), range: chosen }]
}
