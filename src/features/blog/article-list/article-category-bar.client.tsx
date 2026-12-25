'use client'

import type { FC, PropsWithChildren } from 'react'
import { Button } from '@sharpening/core/components/button'
import { ARTICLE_TAG_FILTER_MAX } from '@features/blog/article-list/article-list.constant'
import type { ArticleFilterOption, ArticleListQuery } from '@features/blog/article-list/article-list-query.type'
import { buildArticleListHref } from '@features/blog/article-list/build-article-list-href'
import { OptionCombobox } from '@features/option-combobox/option-combobox'
import { useSearchNavigation } from '@shared/hooks/use-search-navigation'
import { BarLinkGroup } from '@shared/ui/bar-link-group'
import { CountText } from '@shared/ui/count-text'

const ALL_CATEGORIES = { value: 'all', label: '전체' } as const
const TAG_FILTER_LABEL = '태그 필터'
const TAG_PICKER_LABELS = {
    search: '태그 검색',
    searchPlaceholder: '태그 이름',
    list: '태그 목록',
    empty: '일치하는 태그가 없습니다',
} as const

type ArticleCategoryBarProps = PropsWithChildren<{
    query: ArticleListQuery
    categories: readonly ArticleFilterOption[]
    tags: readonly ArticleFilterOption[]
    /** `nofollow` when the category links lead to lists that search engines must not index. */
    categoryRel?: string
    className?: string
}>

/** Filters of a narrow screen: the categories, then the tag picker beside the search form passed as `children`. */
export const ArticleCategoryBar: FC<ArticleCategoryBarProps> = ({ query, categories, tags, categoryRel, className, children }) => {
    const base = { ...query, page: 1 }
    const selectedCount = query.tagIds.length
    const categoryItems = [
        { ...ALL_CATEGORIES, href: buildArticleListHref({ ...base, categoryId: undefined }) },
        ...categories.map(({ id, label, count }) => ({
            value: String(id),
            label,
            count,
            href: buildArticleListHref({ ...base, categoryId: id === query.categoryId ? undefined : id }),
        })),
    ]

    const { isPending, navigate } = useSearchNavigation()

    const changeTags = (tagIds: number[]) => navigate(buildArticleListHref({ ...base, tagIds }))

    return (
        <div data-slot='article-category-bar' aria-busy={isPending || undefined} className={className}>
            <BarLinkGroup
                label='카테고리 필터'
                items={categoryItems}
                value={query.categoryId === undefined ? ALL_CATEGORIES.value : String(query.categoryId)}
                rel={categoryRel}
                className='h-9 shrink-0 border-b border-border bg-card'
            />
            <div className='flex h-9 shrink-0 items-stretch border-b border-border bg-card'>
                {tags.length > 0 ? (
                    <OptionCombobox
                        isMultiple
                        isQueryKept
                        variant='bar'
                        label={selectedCount > 0 ? `${TAG_FILTER_LABEL}, ${selectedCount}개 선택` : TAG_FILTER_LABEL}
                        placeholder='태그'
                        labels={TAG_PICKER_LABELS}
                        options={tags.map(({ id, label, count }) => ({ value: String(id), label: `#${label}`, count, isMono: true }))}
                        value={query.tagIds.map(String)}
                        maxSelected={ARTICLE_TAG_FILTER_MAX}
                        onChange={(values) => changeTags(values.map(Number))}
                        footer={
                            <>
                                <p className='flex items-center px-3 text-2xs text-muted-foreground'>
                                    <CountText value={selectedCount} unit='개 선택 · 모두 포함한 글' />
                                </p>
                                <Button
                                    type='button'
                                    variant='ghost'
                                    size='bar-sm'
                                    disabled={selectedCount === 0}
                                    onClick={() => changeTags([])}
                                    className='border-s border-border px-3 text-muted-foreground hover:text-foreground'>
                                    선택 해제
                                </Button>
                            </>
                        }
                    />
                ) : null}
                {children}
            </div>
        </div>
    )
}
