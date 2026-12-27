import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { getRelatedPosts } from '@entities/post/post'
import type { PostDetail } from '@entities/post/post.schema'
import { createArticlePath } from '@shared/blog/constants/article-path'
import { ListRow } from '@shared/ui/list-row'
import { RowList } from '@shared/ui/row-list'
import { SectionBar } from '@shared/ui/section-bar'
import { Timestamp } from '@shared/ui/timestamp'
import { getCategoryNeighbors } from '@widgets/blog/post-detail/get-category-neighbors'

export type PostTaggedListProps = {
    post: Pick<PostDetail, 'postId' | 'categoryId' | 'tags'>
    className?: string
}

const SHOWN_LIMIT = 4
const FETCH_LIMIT = 10
const TITLE_ID = 'post-tagged-title'
const TAG_SEPARATOR = ', '

/** Posts that share a tag with this one, without those that the aside already shows. */
export const PostTaggedList: FC<PostTaggedListProps> = async ({ post: { postId, categoryId, tags }, className }) => {
    if (tags.length === 0) return null

    const tagIds = new Set(tags.map(({ tagId }) => tagId))
    const [related, neighbors] = await Promise.all([
        getRelatedPosts(postId, FETCH_LIMIT),
        categoryId === null ? null : getCategoryNeighbors(postId, categoryId),
    ])
    const shownIds = new Set(neighbors?.posts.map((item) => item.postId))
    const tagged = related
        .filter((item) => !shownIds.has(item.postId))
        .map((item) => ({ ...item, sharedTags: item.tags.filter(({ tagId }) => tagIds.has(tagId)) }))
        .filter(({ sharedTags }) => sharedTags.length > 0)
        .slice(0, SHOWN_LIMIT)
    if (tagged.length === 0) return null

    return (
        <section data-slot='post-tagged' aria-labelledby={TITLE_ID} className={cn('flex min-w-0 flex-col bg-card', className)}>
            <SectionBar eyebrow='RELATED' title='태그가 같은 글' titleId={TITLE_ID} />
            <RowList labelledBy={TITLE_ID} hasClosingLine={false}>
                {tagged.map((item) => (
                    <ListRow
                        key={item.postId}
                        href={createArticlePath(item.postId)}
                        prefetch={false}
                        title={item.title}
                        description={
                            <>
                                <Timestamp value={item.publishedAt ?? item.updatedAt} format='date' />
                                <span aria-hidden='true'> · </span>
                                {item.sharedTags.map(({ tag }) => tag).join(TAG_SEPARATOR)}
                            </>
                        }
                    />
                ))}
            </RowList>
        </section>
    )
}
