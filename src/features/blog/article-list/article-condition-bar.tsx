import type { FC } from 'react'
import type { ArticleFilterOption, ArticleListQuery } from '@features/blog/article-list/article-list-query.type'
import { buildArticleListHref } from '@features/blog/article-list/build-article-list-href'
import { buildArticleListResetHref } from '@features/blog/article-list/build-article-list-reset-href'
import { CONDITION_BAR_LABELS } from '@shared/constants/condition-bar-label'
import { ConditionBar } from '@shared/ui/condition-bar'
import { CountText } from '@shared/ui/count-text'

type ArticleConditionBarProps = {
    query: ArticleListQuery
    categories: readonly ArticleFilterOption[]
    tags: readonly ArticleFilterOption[]
    total?: number
}

export const ArticleConditionBar: FC<ArticleConditionBarProps> = ({ query, categories, tags, total }) => {
    const base = { ...query, page: 1 }
    const items = [
        ...categories
            .filter(({ id }) => id === query.categoryId)
            .map(({ label }) => ({
                id: 'category',
                label,
                name: `카테고리 ${label}`,
                removeHref: buildArticleListHref({ ...base, categoryId: undefined }),
            })),
        ...query.tagIds.flatMap((tagId) =>
            tags
                .filter(({ id }) => id === tagId)
                .map(({ label }) => ({
                    id: `tag-${tagId}`,
                    label: `#${label}`,
                    name: `태그 ${label}`,
                    isMono: true,
                    removeHref: buildArticleListHref({ ...base, tagIds: query.tagIds.filter((id) => id !== tagId) }),
                })),
        ),
        ...(query.keyword
            ? [
                  {
                      id: 'keyword',
                      label: `"${query.keyword}"`,
                      name: `검색어 ${query.keyword}`,
                      removeHref: buildArticleListHref({ ...base, keyword: undefined }),
                  },
              ]
            : []),
        ...(query.isNoticeOnly
            ? [{ id: 'notice', label: '공지만', name: '공지만', removeHref: buildArticleListHref({ ...base, isNoticeOnly: false }) }]
            : []),
    ]

    return (
        <ConditionBar
            labels={CONDITION_BAR_LABELS}
            items={items}
            resetHref={buildArticleListResetHref(query.status)}
            result={
                total === undefined ? undefined : (
                    <>
                        결과 <CountText value={total} unit='편' />
                    </>
                )
            }
        />
    )
}
