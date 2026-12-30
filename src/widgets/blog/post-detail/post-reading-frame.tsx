import type { FC, PropsWithChildren, ReactNode } from 'react'
import { ScrollbarToc } from '@sharpening/core/components/scrollbar-toc'
import { PostTocCollapsible, type PostTocCollapsibleProps } from '@features/blog/post-detail/post-toc-collapsible.client'
import { PostDetailFacts, type PostDetailFactsProps } from '@features/blog/post/post-detail-facts'
import { PostHead, type PostHeadProps } from '@features/blog/post/post-head'
import { POST_DETAIL_BODY_SLOT, POST_DETAIL_RAIL_CLASS_NAME } from '@widgets/blog/post-detail/post-detail-layout.constant'

export type PostReadingFrameProps = PropsWithChildren<
    Pick<PostHeadProps, 'commentCountValue'> & {
        post: PostHeadProps['post'] & PostDetailFactsProps['post'] & { postId: number }
        toc: PostTocCollapsibleProps['items']
        gridClassName: string
        /** Stands above the title. */
        notice?: ReactNode
    }
>

/** Screen around an article: its title, its facts, its contents, and a rail for the scrollbar. The grid below them holds `children`, and the article in it needs `POST_DETAIL_BODY_SLOT`. */
export const PostReadingFrame: FC<PostReadingFrameProps> = ({ post, toc, gridClassName, notice, commentCountValue, children }) => (
    <>
        <div className='flex flex-1 items-stretch'>
            <div className='flex min-w-0 flex-1 flex-col gap-px bg-border'>
                {notice}
                <PostHead post={post} hasFactsColumn commentCountValue={commentCountValue} />
                <PostDetailFacts post={post} commentCountValue={commentCountValue} className='hidden xl:flex' />
                <PostTocCollapsible items={toc} />
                <div data-slot='post-detail-grid' className={gridClassName}>
                    {children}
                </div>
            </div>
            <div aria-hidden='true' data-slot='scrollbar-toc-rail' className={POST_DETAIL_RAIL_CLASS_NAME} />
        </div>
        <ScrollbarToc containerSelector={`[data-slot='${POST_DETAIL_BODY_SLOT}']`} contentKey={post.postId} />
    </>
)
