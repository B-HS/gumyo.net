import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { getPostList } from '@entities/post/post'
import type { PostDetail } from '@entities/post/post.schema'
import { createArticlePath, createCategoryListPath } from '@shared/blog/constants/article-path'
import { CountText } from '@shared/ui/count-text'
import { ListRow } from '@shared/ui/list-row'
import { RowList } from '@shared/ui/row-list'
import { SectionBar } from '@shared/ui/section-bar'
import { SectionMoreLink } from '@shared/ui/section-more-link'
import { Timestamp } from '@shared/ui/timestamp'

export type PostRelatedListProps = {
    post: Pick<PostDetail, 'postId' | 'categoryId' | 'categoryName'>
    className?: string
}

const SHOWN_LIMIT = 4
const FETCH_LIMIT = SHOWN_LIMIT + 1
const TITLE_ID = 'post-related-title'

export const PostRelatedList: FC<PostRelatedListProps> = async ({ post: { postId, categoryId, categoryName }, className }) => {
    if (categoryId === null || !categoryName) return null

    const { data, pagination } = await getPostList({ categoryId, limit: FETCH_LIMIT })
    const related = data.filter((item) => item.postId !== postId).slice(0, SHOWN_LIMIT)
    if (related.length === 0) return null

    return (
        <section data-slot='post-related' aria-labelledby={TITLE_ID} className={cn('flex min-w-0 flex-col bg-card', className)}>
            <SectionBar eyebrow='MORE IN' title={categoryName} titleId={TITLE_ID} count={pagination.total} countUnit='편' />
            <RowList labelledBy={TITLE_ID} hasClosingLine={false}>
                {related.map((item) => (
                    <ListRow
                        key={item.postId}
                        href={createArticlePath(item.postId)}
                        prefetch={false}
                        title={item.title}
                        description={
                            <>
                                <Timestamp value={item.publishedAt ?? item.updatedAt} format='date' />
                                <span aria-hidden='true'> · </span>
                                <CountText value={item.readingMinutes} unit='분' />
                            </>
                        }
                    />
                ))}
            </RowList>
            <SectionMoreLink variant='foot' href={createCategoryListPath(categoryId)} label={`${categoryName} 글 모두 보기`} />
        </section>
    )
}
