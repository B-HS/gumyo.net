import Link from 'next/link'
import type { FC, ReactNode } from 'react'
import { Badge, badgeVariants } from '@sharpening/core/components/badge'
import { Marker } from '@sharpening/core/components/marker'
import { cn } from '@sharpening/core/lib/cn'
import type { PostDetail } from '@entities/post/post.schema'
import { getPostFacts, type PostFactsSource } from '@features/blog/post/get-post-facts'
import { PostHeader } from '@features/board/post-header'
import { createCategoryListPath } from '@shared/blog/constants/article-path'

export type PostHeadProps = {
    post: Pick<PostDetail, 'title' | 'categoryId' | 'categoryName' | 'isNotice' | 'isPublished' | 'isHide'> & PostFactsSource
    titleTag?: 'h1' | 'h2'
    hasFactsColumn?: boolean
    isPreview?: boolean
    commentCountValue?: ReactNode
    className?: string
}

const EMPTY_TITLE_LABEL = '제목을 입력하세요'
const FACT_PREFIX = { written: '', updated: '수정 ', reading: '', comments: '댓글 ' } as const

export const PostHead: FC<PostHeadProps> = ({ post, titleTag, hasFactsColumn = false, isPreview = false, commentCountValue, className }) => {
    const { title, categoryId, categoryName, isNotice, isPublished, isHide } = post
    const facts = getPostFacts(post, commentCountValue)
    const hasBadges = Boolean(categoryName) || isNotice || !isPublished || isHide
    const isCategoryLinked = !isPreview && categoryId !== null

    return (
        <PostHeader
            title={title || EMPTY_TITLE_LABEL}
            titleTag={titleTag}
            titleClassName={title ? undefined : 'text-muted-foreground'}
            factsClassName={hasFactsColumn ? 'xl:hidden' : undefined}
            className={className}
            badges={
                hasBadges ? (
                    <>
                        {categoryName && isCategoryLinked ? (
                            <Link
                                href={createCategoryListPath(categoryId)}
                                prefetch={false}
                                className={cn(
                                    badgeVariants({ variant: 'outline' }),
                                    'transition-colors outline-none hover:bg-muted/60 focus-visible:border-ring',
                                )}>
                                {categoryName}
                            </Link>
                        ) : null}
                        {categoryName && !isCategoryLinked ? <Badge variant='outline'>{categoryName}</Badge> : null}
                        {isNotice ? <Marker label='NOTICE' /> : null}
                        {isPublished ? null : <Badge variant='warning'>초안</Badge>}
                        {isHide ? <Badge variant='outline'>숨김</Badge> : null}
                    </>
                ) : null
            }
            facts={
                facts.length > 0
                    ? facts.map(({ key, value }) => (
                          <span key={key}>
                              {FACT_PREFIX[key]}
                              {value}
                          </span>
                      ))
                    : null
            }
        />
    )
}
