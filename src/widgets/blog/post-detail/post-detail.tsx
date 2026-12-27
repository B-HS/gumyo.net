import type { FC } from 'react'
import { ScrollbarToc } from '@sharpening/core/components/scrollbar-toc'
import { cn } from '@sharpening/core/lib/cn'
import type { CommentRecord } from '@entities/post-comment/post-comment.schema'
import type { PostDetailResponse } from '@entities/post/post.schema'
import { CommentCountProvider } from '@features/blog/comment-count/comment-count-provider.client'
import { CommentCount } from '@features/blog/comment-count/comment-count.client'
import { POST_MARKDOWN_LABELS } from '@features/blog/post-detail/markdown-labels.constant'
import { PostTocCollapsible } from '@features/blog/post-detail/post-toc-collapsible.client'
import { PostDetailFacts } from '@features/blog/post/post-detail-facts'
import { PostHead } from '@features/blog/post/post-head'
import { PostPager } from '@features/blog/post/post-pager'
import { TagList } from '@features/blog/tag-list/tag-list'
import { renderMarkdown } from '@features/markdown/render-markdown'
import { Prose } from '@shared/ui/prose'
import { PostCommentSection } from '@widgets/blog/comment/comment-section.client'
import { OwnerCard } from '@widgets/blog/owner-card/owner-card'
import {
    POST_DETAIL_AREA_CLASS_NAME,
    POST_DETAIL_ASIDE_CLASS_NAME,
    POST_DETAIL_ASIDE_NAV_CLASS_NAME,
    POST_DETAIL_ASIDE_STICKY_CLASS_NAME,
    POST_DETAIL_BODY_SLOT,
    POST_DETAIL_GRID_CLASS_NAME,
    POST_DETAIL_RAIL_CLASS_NAME,
} from '@widgets/blog/post-detail/post-detail-layout.constant'
import { PostDetailPageBar } from '@widgets/blog/post-detail/post-detail-page-bar'
import { PostRelatedList } from '@widgets/blog/post-detail/post-related-list'
import { PostTaggedList } from '@widgets/blog/post-detail/post-tagged-list'

export type PostDetailViewProps = {
    detail: PostDetailResponse
    comments: readonly CommentRecord[]
}

export const PostDetailView: FC<PostDetailViewProps> = ({ detail: { post, prev, next }, comments }) => {
    const { content, toc } = renderMarkdown(post.description, { labels: POST_MARKDOWN_LABELS, imageMeta: post.images })

    return (
        <CommentCountProvider initialCount={post.commentCount}>
            <PostDetailPageBar post={post} />
            <div className='flex flex-1 items-stretch'>
                <div className='flex min-w-0 flex-1 flex-col gap-px bg-border'>
                    <PostHead post={post} hasFactsColumn commentCountValue={<CommentCount />} />
                    <PostDetailFacts post={post} commentCountValue={<CommentCount />} className='hidden xl:flex' />
                    <PostTocCollapsible items={toc} />
                    <div data-slot='post-detail-grid' className={POST_DETAIL_GRID_CLASS_NAME}>
                        <div className={cn('flex min-w-0 flex-col bg-card', POST_DETAIL_AREA_CLASS_NAME.BODY)}>
                            <article data-slot={POST_DETAIL_BODY_SLOT} className='min-w-0 flex-1 p-4 sm:p-6'>
                                <Prose>{content}</Prose>
                                {post.tags.length > 0 ? <TagList tags={post.tags} className='mt-10' /> : null}
                            </article>
                            <PostTaggedList post={post} className='border-t border-border' />
                        </div>
                        <PostPager prev={prev} next={next} orientation='horizontal' className='lg:hidden' />
                        <aside aria-label='작성자와 이어 읽을 글' className={cn(POST_DETAIL_ASIDE_CLASS_NAME, POST_DETAIL_AREA_CLASS_NAME.ASIDE)}>
                            <div data-slot='post-detail-aside' className={POST_DETAIL_ASIDE_STICKY_CLASS_NAME}>
                                <OwnerCard className='border-border lg:border-b' />
                                <div data-slot='post-detail-aside-nav' className={POST_DETAIL_ASIDE_NAV_CLASS_NAME}>
                                    <PostPager prev={prev} next={next} orientation='vertical' className='hidden lg:grid' />
                                    <PostRelatedList post={post} className='border-t border-border' />
                                </div>
                            </div>
                        </aside>
                        <PostCommentSection
                            postId={post.postId}
                            serverComments={comments}
                            isClosed={!post.isComment}
                            className={POST_DETAIL_AREA_CLASS_NAME.COMMENTS}
                        />
                    </div>
                </div>
                <div aria-hidden='true' data-slot='scrollbar-toc-rail' className={POST_DETAIL_RAIL_CLASS_NAME} />
            </div>
            <ScrollbarToc containerSelector={`[data-slot='${POST_DETAIL_BODY_SLOT}']`} contentKey={post.postId} />
        </CommentCountProvider>
    )
}
