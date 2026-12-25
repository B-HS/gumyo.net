'use client'

import type { FC } from 'react'
import type { ArticleSourceOption } from '@features/trender/article-filter-bar/article-filter-bar.client'
import { PERIOD_OPTIONS } from '@shared/trender/constants/article-filter'
import { type ArticleSearch, createArticleHref } from '@shared/trender/lib/article-search'
import { ConditionBar, type ConditionBarItem } from '@shared/ui/condition-bar'
import { useFocusHandoff } from '@shared/ui/use-focus-handoff'

export type ArticleConditionBarProps = {
    path: string
    search: Partial<ArticleSearch>
    /** Names the chosen source. */
    sources?: readonly ArticleSourceOption[] | null
}

const LABELS = { eyebrow: 'FILTER', list: '적용한 조건', remove: '{name} 조건 빼기', reset: '초기화' } as const
const UNKNOWN_SOURCE_LABEL = '선택한 소스'

/** Active filters of an article list. The language always has a value, so it is not a condition. */
export const ArticleConditionBar: FC<ArticleConditionBarProps> = ({ path, search, sources }) => {
    const handoffRef = useFocusHandoff((leaving) => {
        const searchInput = leaving.parentElement?.querySelector<HTMLElement>('input[type=search]')
        return () => searchInput
    })

    const { lang, period, sourceIds = [], q } = search
    const source = sourceIds.join(',')
    const periodLabel = PERIOD_OPTIONS.find(({ value }) => value === period)?.label
    const sourceLabel = sources?.find(({ value }) => value === source)?.label ?? UNKNOWN_SOURCE_LABEL

    const items: ConditionBarItem[] = [
        ...(periodLabel
            ? [
                  {
                      id: 'period',
                      label: periodLabel,
                      name: `기간 ${periodLabel}`,
                      removeHref: createArticleHref(path, { ...search, period: undefined }),
                  },
              ]
            : []),
        ...(source
            ? [{ id: 'source', label: sourceLabel, name: `소스 ${sourceLabel}`, removeHref: createArticleHref(path, { ...search, sourceIds: [] }) }]
            : []),
        ...(q ? [{ id: 'keyword', label: `"${q}"`, name: `검색어 ${q}`, removeHref: createArticleHref(path, { ...search, q: '' }) }] : []),
    ]

    if (items.length === 0) return null

    return (
        <div ref={handoffRef}>
            <ConditionBar labels={LABELS} items={items} resetHref={createArticleHref(path, { lang })} />
        </div>
    )
}
