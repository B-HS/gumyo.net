'use client'

import { CalendarX, FilePen, MessageSquareOff, Newspaper, Pin, Send, Undo2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { type FC, useRef, useState } from 'react'
import type { AdminPostListItem } from '@entities/post/post-admin.schema'
import { ResourceTable } from '@features/gumyo/resource-table/resource-table'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { StatusBadge } from '@features/gumyo/status-badge/status-badge'
import { useLastPage } from '@shared/gumyo/hooks/use-last-page'
import { createListHref } from '@shared/gumyo/lib/list-query'
import type { ActionMenuItem } from '@shared/ui/action-menu'
import { formatCount } from '@shared/ui/format-count'
import { Timestamp } from '@shared/ui/timestamp'
import { getPostState, getPostTitle, NO_CATEGORY_LABEL, POST_STATUS_LABEL, POST_STATUS_TONE } from '@widgets/gumyo/post-list/post-label.constant'
import { getDefaultPostSort, POST_LIST_PATH, type PostListAddress } from '@widgets/gumyo/post-list/post-list-query'
import { type PostPublishChange, PostPublishDialog } from '@widgets/gumyo/post-list/post-publish-dialog.client'
import { PostQuickView } from '@widgets/gumyo/post-list/post-quick-view.client'
import { PostAdminMenu } from '@widgets/post/post-admin-menu.client'

type PostTableProps = {
    query: PostListAddress
    posts: readonly AdminPostListItem[]
    totalPages: number
    blogOrigin: string
    /** Whether the viewer may change and delete posts. */
    canManage: boolean
}

const PUBLISH_ITEM = {
    publish: { label: '공개', icon: <Send /> },
    unschedule: { label: '예약 취소', icon: <CalendarX /> },
    takeDown: { label: '내리기', icon: <Undo2 /> },
} as const satisfies Record<PostPublishChange, Pick<ActionMenuItem, 'label' | 'icon'>>
const NUMBER_CLASS_NAME = 'font-mono text-2xs tabular-nums'
const MARK_CLASS_NAME = 'size-3.5 shrink-0 text-muted-foreground'

const getPublishChange = ({ isPublished, status }: AdminPostListItem): PostPublishChange => {
    if (!isPublished) return 'publish'
    return status === 'scheduled' ? 'unschedule' : 'takeDown'
}

export const PostTable: FC<PostTableProps> = ({ query, posts, totalPages, blogOrigin, canManage }) => {
    const contentRef = useRef<HTMLDivElement>(null)

    const [quickViewPost, setQuickViewPost] = useState<AdminPostListItem | null>(null)
    const [isQuickViewOpen, setIsQuickViewOpen] = useState(false)
    const [publishTarget, setPublishTarget] = useState<{ post: AdminPostListItem; change: PostPublishChange } | null>(null)
    const [isPublishOpen, setIsPublishOpen] = useState(false)

    const router = useRouter()
    const isPastEnd = useLastPage({ page: query.page, totalPages, getHref: (page) => createListHref(POST_LIST_PATH, query, { page }) })

    const getBlogHref = (post: AdminPostListItem) => `${blogOrigin}/${getPostState(post) === 'published' ? 'article' : 'preview'}/${post.postId}`

    const getMenuItems = (post: AdminPostListItem): readonly ActionMenuItem[] => {
        const change = getPublishChange(post)

        return [
            {
                ...PUBLISH_ITEM[change],
                key: change,
                onSelect: () => {
                    setPublishTarget({ post, change })
                    setIsPublishOpen(true)
                },
            },
            { key: 'edit', label: 'blog 에서 편집', icon: <FilePen />, href: `${blogOrigin}/edit/${post.postId}` },
        ]
    }

    const handleQuickView = (post: AdminPostListItem) => {
        setQuickViewPost(post)
        setIsQuickViewOpen(true)
    }

    const handlePublishCloseFocus = (event: Event) => {
        event.preventDefault()
        const menu = contentRef.current?.querySelector<HTMLElement>(`[data-post-menu='${publishTarget?.post.postId}'] button`)
        const table = contentRef.current?.querySelector<HTMLElement>('[data-slot=resource-table]')
        ;(menu ?? table)?.focus()
    }

    const menuColumn: ResourceTableColumn<AdminPostListItem> = {
        key: 'menu',
        label: '관리',
        isPriority: true,
        className: 'w-12 px-0! text-center',
        render: (post) => (
            <div data-post-menu={post.postId} className='flex h-full items-stretch justify-center'>
                <PostAdminMenu
                    postId={post.postId}
                    initialFlags={{ isNotice: post.isNotice, isHide: post.isHide, isComment: post.isComment }}
                    commentCount={post.commentCount}
                    revision={post.revision}
                    extraItems={getMenuItems(post)}
                />
            </div>
        ),
    }
    const columns: readonly ResourceTableColumn<AdminPostListItem>[] = [
        {
            key: 'title',
            label: '제목',
            isPriority: true,
            render: (post) => (
                <span className='flex min-w-0 items-center gap-1.5'>
                    <a
                        href={getBlogHref(post)}
                        target='_blank'
                        rel='noreferrer'
                        title={getPostTitle(post)}
                        className='block max-w-36 truncate leading-normal font-medium underline-offset-4 hover:underline md:max-w-80'>
                        {getPostTitle(post)}
                    </a>
                    {post.isNotice ? <Pin role='img' aria-label='공지' className={MARK_CLASS_NAME} /> : null}
                    {post.isComment ? null : <MessageSquareOff role='img' aria-label='댓글 닫힘' className={MARK_CLASS_NAME} />}
                </span>
            ),
        },
        {
            key: 'status',
            label: '상태',
            isPriority: true,
            render: (post) => {
                const state = getPostState(post)
                return (
                    <span className='flex items-center gap-2'>
                        <StatusBadge tone={POST_STATUS_TONE[state]} label={POST_STATUS_LABEL[state]} />
                        {post.hasDraft ? <StatusBadge tone='warning' label='작업본' /> : null}
                    </span>
                )
            },
        },
        {
            key: 'category',
            label: '카테고리',
            render: ({ categoryName }) =>
                categoryName === null ? (
                    <span className='text-2xs text-muted-foreground'>{NO_CATEGORY_LABEL}</span>
                ) : (
                    <span title={categoryName} className='block max-w-32 truncate leading-normal'>
                        {categoryName}
                    </span>
                ),
        },
        {
            key: 'publishedAt',
            label: '공개일',
            sortKey: 'publishedAt',
            firstOrder: 'desc',
            render: ({ publishedAt }) => (publishedAt ? <Timestamp value={publishedAt} /> : null),
        },
        {
            key: 'views',
            label: '조회 수',
            sortKey: 'views',
            firstOrder: 'desc',
            align: 'end',
            className: NUMBER_CLASS_NAME,
            render: ({ views }) => formatCount(views),
        },
        {
            key: 'comments',
            label: '댓글 수',
            align: 'end',
            className: NUMBER_CLASS_NAME,
            render: ({ commentCount }) => formatCount(commentCount),
        },
        {
            key: 'updatedAt',
            label: '고친 날',
            sortKey: 'updatedAt',
            firstOrder: 'desc',
            render: ({ updatedAt }) => <Timestamp value={updatedAt} format='date' />,
        },
        {
            key: 'createdAt',
            label: '만든 날',
            sortKey: 'createdAt',
            firstOrder: 'desc',
            render: ({ createdAt }) => <Timestamp value={createdAt} format='date' />,
        },
        ...(canManage ? [menuColumn] : []),
    ]

    return (
        <div ref={contentRef} className='flex grow flex-col'>
            <ResourceTable
                pathname={POST_LIST_PATH}
                query={query}
                label='글 목록'
                columns={columns}
                rows={isPastEnd ? undefined : posts}
                getRowId={({ postId }) => postId.toString()}
                getRowName={getPostTitle}
                defaultSort={getDefaultPostSort(query.status)}
                empty={{ title: '글이 없습니다', icon: <Newspaper /> }}
                onRetry={() => router.refresh()}
                onQuickView={handleQuickView}
            />
            {quickViewPost ? <PostQuickView post={quickViewPost} isOpen={isQuickViewOpen} onOpenChange={setIsQuickViewOpen} /> : null}
            {publishTarget ? (
                <PostPublishDialog
                    {...publishTarget}
                    isOpen={isPublishOpen}
                    onOpenChange={setIsPublishOpen}
                    onCloseAutoFocus={handlePublishCloseFocus}
                />
            ) : null}
        </div>
    )
}
