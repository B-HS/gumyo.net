import type { FC } from 'react'
import { ScrollbarToc } from '@sharpening/core/components/scrollbar-toc'
import { cn } from '@sharpening/core/lib/cn'
import type { PostEditorResponse } from '@entities/post/post-admin.schema'
import type { ArticleListStatus } from '@features/blog/article-list/article-list.constant'
import { buildArticleListHref } from '@features/blog/article-list/build-article-list-href'
import { BlogPageBar } from '@features/blog/page-bar/blog-page-bar'
import { POST_MARKDOWN_LABELS } from '@features/blog/post-detail/markdown-labels.constant'
import { PostTocCollapsible } from '@features/blog/post-detail/post-toc-collapsible.client'
import { selectPostPreviewKind } from '@features/blog/post-detail/select-post-preview-kind'
import { PostDetailFacts } from '@features/blog/post/post-detail-facts'
import { PostEditLink } from '@features/blog/post/post-edit-link'
import { PostHead } from '@features/blog/post/post-head'
import { TagList } from '@features/blog/tag-list/tag-list'
import { renderMarkdown } from '@features/markdown/render-markdown'
import { ARTICLE_LIST_PATH, createCategoryListPath } from '@shared/blog/constants/article-path'
import { PageBarBack } from '@shared/ui/page-bar-back'
import { PageBarTrail } from '@shared/ui/page-bar-trail'
import { Prose } from '@shared/ui/prose'
import { OwnerCard } from '@widgets/blog/owner-card/owner-card'
import {
    POST_DETAIL_ASIDE_CLASS_NAME,
    POST_DETAIL_BODY_SLOT,
    POST_DETAIL_RAIL_CLASS_NAME,
    POST_PREVIEW_AREA_CLASS_NAME,
    POST_PREVIEW_ASIDE_STICKY_CLASS_NAME,
    POST_PREVIEW_GRID_CLASS_NAME,
} from '@widgets/blog/post-detail/post-detail-layout.constant'
import { PostStatusAlert } from '@widgets/blog/post-detail/post-status-alert'
import { PostAdminMenu } from '@widgets/post/post-admin-menu.client'

type PostPreviewViewProps = {
    editor: PostEditorResponse
}

const createStatusListPath = (status: ArticleListStatus) => buildArticleListHref({ tagIds: [], isNoticeOnly: false, status, page: 1 })

const LIST_TRAIL_ITEM = { label: '글', href: ARTICLE_LIST_PATH }
const PREVIEW_TRAIL_ITEM = { label: '미리보기' }
const STATUS_TRAIL = {
    draft: { label: '초안', href: createStatusListPath('draft') },
    scheduled: { label: '예약', href: createStatusListPath('scheduled') },
    revising: { label: '작업본', href: createStatusListPath('revising') },
    hidden: { label: '숨김 글', href: createStatusListPath('hidden') },
} as const

const getShownPost = ({ post, draft }: PostEditorResponse) => {
    if (!draft) return post

    const { title, description, categoryId, isNotice, isHide, isComment, savedAt, readingMinutes } = draft

    return {
        ...post,
        title,
        description,
        categoryId,
        categoryName: draft.categoryName ?? (categoryId === post.categoryId ? post.categoryName : null),
        tags: draft.tags ?? post.tags.filter(({ tagId }) => draft.tagIds.includes(tagId)),
        images: draft.images ?? post.images,
        isNotice,
        isHide,
        isComment,
        updatedAt: savedAt,
        readingMinutes,
    }
}

export const PostPreviewView: FC<PostPreviewViewProps> = ({ editor }) => {
    const { post, draft } = editor
    const { postId, publishedAt, commentCount, isNotice, isComment, isHide } = post
    const kind = selectPostPreviewKind(post, draft !== null)
    const shownPost = getShownPost(editor)
    const { categoryId, categoryName, tags } = shownPost
    const { content, toc } = renderMarkdown(shownPost.description, { labels: POST_MARKDOWN_LABELS, imageMeta: shownPost.images })
    const statusTrail = kind ? STATUS_TRAIL[kind] : null
    const categoryTrail = categoryId !== null && categoryName ? { label: categoryName, href: createCategoryListPath(categoryId) } : null
    const parentTrail = statusTrail ?? categoryTrail

    return (
        <>
            <BlogPageBar
                lead={<PageBarBack href={statusTrail?.href ?? ARTICLE_LIST_PATH} label={statusTrail ? `${statusTrail.label} 목록` : '글 목록'} />}
                endActions={[
                    <PostEditLink key='edit' postId={postId} />,
                    <PostAdminMenu
                        key='more'
                        postId={postId}
                        initialFlags={{ isNotice, isComment, isHide }}
                        commentCount={commentCount}
                        deletedRedirectPath={ARTICLE_LIST_PATH}
                    />,
                ]}>
                <PageBarTrail label='위치' items={[LIST_TRAIL_ITEM, ...(parentTrail ? [parentTrail] : []), PREVIEW_TRAIL_ITEM]} />
            </BlogPageBar>
            <div className='flex flex-1 items-stretch'>
                <div className='flex min-w-0 flex-1 flex-col gap-px bg-border'>
                    {kind ? <PostStatusAlert postId={postId} kind={kind} publishedAt={publishedAt} /> : null}
                    <PostHead post={shownPost} hasFactsColumn />
                    <PostDetailFacts post={shownPost} className='hidden xl:flex' />
                    <PostTocCollapsible items={toc} />
                    <div data-slot='post-detail-grid' className={POST_PREVIEW_GRID_CLASS_NAME}>
                        <article data-slot={POST_DETAIL_BODY_SLOT} className={cn('min-w-0 bg-card p-4 sm:p-6', POST_PREVIEW_AREA_CLASS_NAME.BODY)}>
                            <Prose>{content}</Prose>
                            {tags.length > 0 ? <TagList tags={tags} className='mt-10' /> : null}
                        </article>
                        <aside aria-label='작성자' className={cn(POST_DETAIL_ASIDE_CLASS_NAME, POST_PREVIEW_AREA_CLASS_NAME.ASIDE)}>
                            <div data-slot='post-detail-aside' className={POST_PREVIEW_ASIDE_STICKY_CLASS_NAME}>
                                <OwnerCard />
                            </div>
                        </aside>
                    </div>
                </div>
                <div aria-hidden='true' data-slot='scrollbar-toc-rail' className={POST_DETAIL_RAIL_CLASS_NAME} />
            </div>
            <ScrollbarToc containerSelector={`[data-slot='${POST_DETAIL_BODY_SLOT}']`} contentKey={postId} />
        </>
    )
}
