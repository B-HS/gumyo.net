'use client'

import { X } from 'lucide-react'
import Link from 'next/link'
import type { FC } from 'react'
import { badgeVariants } from '@sharpening/core/components/badge'
import { Button } from '@sharpening/core/components/button'
import { SidebarNavItem } from '@sharpening/core/components/sidebar'
import { cn } from '@sharpening/core/lib/cn'
import { ARTICLE_TAG_FILTER_MAX } from '@features/blog/article-list/article-list.constant'
import type { ArticleFilterOption, ArticleListQuery } from '@features/blog/article-list/article-list-query.type'
import { buildArticleListHref } from '@features/blog/article-list/build-article-list-href'
import { SITE_TRACK } from '@shared/constants/site-track'
import { CountText } from '@shared/ui/count-text'
import { formatCount } from '@shared/ui/format-count'
import { LinkPending } from '@shared/ui/link-pending'
import { SectionBar } from '@shared/ui/section-bar'

const CATEGORY_TITLE_ID = 'article-rail-category-title'
const TAG_TITLE_ID = 'article-rail-tag-title'
const TAG_MATCH_HINT_MIN = 2
const FILTER_LINK_PROPS = { scroll: false, prefetch: false } as const

type ArticleFilterRailProps = {
    query: ArticleListQuery
    categories: readonly ArticleFilterOption[]
    tags: readonly ArticleFilterOption[]
    /** `nofollow` when the category links lead to lists that search engines must not index. */
    categoryRel?: string
}

export const ArticleFilterRail: FC<ArticleFilterRailProps> = ({ query, categories, tags, categoryRel }) => {
    const base = { ...query, page: 1 }
    const categoryRows = [{ id: undefined, label: '전체', count: undefined }, ...categories]
    const selectedCount = query.tagIds.length
    const isTagLimitReached = selectedCount >= ARTICLE_TAG_FILTER_MAX

    return (
        <aside
            aria-label='글 필터'
            data-slot='article-filter-rail'
            className={cn('hidden shrink-0 flex-col border-e border-border bg-sidebar lg:flex', SITE_TRACK.RAIL)}>
            {categories.length > 0 ? (
                <section aria-labelledby={CATEGORY_TITLE_ID} className='flex flex-col border-b border-border'>
                    <SectionBar variant='rail' eyebrow='CATEGORY' title='카테고리' titleId={CATEGORY_TITLE_ID} count={categories.length} />
                    <ul className='flex flex-col py-1'>
                        {categoryRows.map(({ id, label, count }) => {
                            const isActive = query.categoryId === id

                            return (
                                <li key={id ?? 'all'}>
                                    <SidebarNavItem
                                        asChild
                                        isActive={isActive}
                                        aria-current={isActive ? 'true' : undefined}
                                        trailing={count === undefined ? undefined : <CountText value={count} />}
                                        className='px-3.5'>
                                        <Link
                                            {...FILTER_LINK_PROPS}
                                            href={buildArticleListHref({ ...base, categoryId: isActive ? undefined : id })}
                                            rel={categoryRel}>
                                            {label}
                                            <LinkPending />
                                        </Link>
                                    </SidebarNavItem>
                                </li>
                            )
                        })}
                    </ul>
                </section>
            ) : null}
            {tags.length > 0 ? (
                <section aria-labelledby={TAG_TITLE_ID} className='flex flex-col'>
                    <SectionBar
                        variant='rail'
                        eyebrow='TAGS'
                        title='태그'
                        titleId={TAG_TITLE_ID}
                        count={tags.length}
                        end={
                            selectedCount > 0 ? (
                                <Button
                                    asChild
                                    variant='ghost'
                                    size='bar-sm'
                                    className={cn('border-s border-border text-muted-foreground hover:text-foreground', SITE_TRACK.LINK)}>
                                    <Link
                                        {...FILTER_LINK_PROPS}
                                        href={buildArticleListHref({ ...base, tagIds: [] })}
                                        rel='nofollow'
                                        aria-label='태그 선택 해제'>
                                        <X aria-hidden='true' className='size-3' />
                                        해제
                                        <LinkPending />
                                    </Link>
                                </Button>
                            ) : undefined
                        }
                    />
                    {selectedCount >= TAG_MATCH_HINT_MIN ? (
                        <p className='border-b border-border px-3.5 py-2 text-2xs leading-normal text-muted-foreground'>
                            선택한 태그 <CountText value={selectedCount} unit='개' />를 모두 포함한 글
                        </p>
                    ) : null}
                    <ul aria-label='태그 필터' className='flex flex-wrap gap-1.5 p-3.5'>
                        {tags.map(({ id: tagId, label, count }) => {
                            const isSelected = query.tagIds.includes(tagId)
                            const isDisabled = !isSelected && isTagLimitReached
                            const tagIds = isSelected ? query.tagIds.filter((id) => id !== tagId) : [...query.tagIds, tagId]

                            return (
                                <li key={tagId} className='flex max-w-full min-w-0'>
                                    <Link
                                        {...FILTER_LINK_PROPS}
                                        href={buildArticleListHref({ ...base, tagIds })}
                                        rel='nofollow'
                                        aria-current={isSelected ? 'true' : undefined}
                                        aria-disabled={isDisabled || undefined}
                                        className={cn(
                                            badgeVariants({ variant: isSelected ? 'default' : 'outline' }),
                                            'min-w-0 gap-1.5 font-mono transition-colors outline-none focus-visible:border-ring',
                                            !isSelected && 'hover:bg-muted/60',
                                            isDisabled && 'pointer-events-none opacity-40',
                                        )}>
                                        <span className='truncate leading-normal'>#{label}</span>{' '}
                                        <span className={cn('shrink-0 tabular-nums', isSelected ? 'opacity-70' : 'text-muted-foreground')}>
                                            {formatCount(count)}
                                        </span>
                                        <LinkPending />
                                    </Link>
                                </li>
                            )
                        })}
                    </ul>
                </section>
            ) : null}
        </aside>
    )
}
