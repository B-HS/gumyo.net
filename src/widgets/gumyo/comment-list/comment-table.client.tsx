'use client'

import { ListFilter, MessageSquareText } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { type FC, useRef, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { adminDeleteCommentAction } from '@entities/post-comment/post-comment.action'
import type { AdminCommentRecord } from '@entities/post-comment/post-comment.schema'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { ResourceTable } from '@features/gumyo/resource-table/resource-table'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { StatusBadge } from '@features/gumyo/status-badge/status-badge'
import { UserCell } from '@features/gumyo/user-cell/user-cell'
import { runServerAction, unwrapActionResult } from '@shared/api/action-result'
import type { Pagination } from '@shared/api/api-envelope'
import { useConsoleMutation } from '@shared/gumyo/hooks/use-console-mutation'
import { useLastPage } from '@shared/gumyo/hooks/use-last-page'
import { getConsoleErrorMessage, isMissing } from '@shared/gumyo/lib/error-message'
import { createListHref, createListSearch } from '@shared/gumyo/lib/list-query'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { Timestamp } from '@shared/ui/timestamp'
import { createArticleHref, getAuthorName, getCommentStatus, getPostTitle } from '@widgets/gumyo/comment-list/comment-label'
import { COMMENT_LIST_PATH } from '@widgets/gumyo/comment-list/comment-list-query'
import { CommentQuickView } from '@widgets/gumyo/comment-list/comment-quick-view.client'
import { CommentRowMenu } from '@widgets/gumyo/comment-list/comment-row-menu.client'
import { CommentToolbar, type CommentToolbarProps } from '@widgets/gumyo/comment-list/comment-toolbar.client'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'

export type CommentTableProps = Omit<CommentToolbarProps, 'firstEmail'> & {
    comments: readonly AdminCommentRecord[]
    pagination: Pagination
    blogOrigin: string
    /** Whether the viewer has both `comment:write` and `comment:delete`. */
    canManage: boolean
}

const EXCERPT_LENGTH = 60
const TEXT_CLASS_NAME = 'block truncate leading-normal'

const createExcerpt = (comment: string) => {
    const letters = [...comment.replaceAll(/\s+/g, ' ').trim()]
    return letters.length > EXCERPT_LENGTH ? `${letters.slice(0, EXCERPT_LENGTH).join('')}…` : letters.join('')
}

export const CommentTable: FC<CommentTableProps> = ({ comments, pagination, blogOrigin, canManage, ...toolbarProps }) => {
    const contentRef = useRef<HTMLDivElement>(null)

    const [quickViewComment, setQuickViewComment] = useState<AdminCommentRecord | null>(null)
    const [isQuickViewOpen, setIsQuickViewOpen] = useState(false)
    const [deleteTarget, setDeleteTarget] = useState<AdminCommentRecord | null>(null)
    const [isDeleteOpen, setIsDeleteOpen] = useState(false)

    const { query, canOpenUsers } = toolbarProps
    const router = useRouter()
    const isPastEnd = useLastPage({
        page: query.page,
        totalPages: pagination.totalPages,
        getHref: (page) => createListHref(COMMENT_LIST_PATH, query, { page }),
    })
    const { mutateAsync: remove } = useConsoleMutation({
        mutationFn: async ({ commentId, postId }: AdminCommentRecord) =>
            unwrapActionResult(await runServerAction(() => adminDeleteCommentAction(commentId, postId))),
        successMessage: '댓글을 삭제했습니다.',
        toErrorMessage: (error) => getConsoleErrorMessage(error, '댓글을 삭제하지 못했습니다.'),
    })

    const address = { pathname: COMMENT_LIST_PATH, query }

    const handleQuickView = (comment: AdminCommentRecord) => {
        setQuickViewComment(comment)
        setIsQuickViewOpen(true)
    }

    const handleAskDelete = (comment: AdminCommentRecord) => {
        setDeleteTarget(comment)
        setIsDeleteOpen(true)
    }

    const handleDelete = async () => {
        if (deleteTarget === null) return true

        try {
            await remove(deleteTarget)
            return true
        } catch (error) {
            if (!isMissing(error)) return false
            router.refresh()
            return true
        }
    }

    const handleDeleteCloseFocus = (event: Event) => {
        event.preventDefault()
        const button = contentRef.current?.querySelector<HTMLElement>(`[data-comment-menu='${deleteTarget?.commentId}'] button`)
        const table = contentRef.current?.querySelector<HTMLElement>('[data-slot=resource-table]')
        ;(button ?? table)?.focus()
    }

    const menuColumn: ResourceTableColumn<AdminCommentRecord> = {
        key: 'menu',
        label: '메뉴',
        isPriority: true,
        className: 'w-10 px-0! text-center',
        render: (comment) => (
            <span data-comment-menu={comment.commentId} className='inline-flex align-middle'>
                <CommentRowMenu comment={comment} onRequestDelete={() => handleAskDelete(comment)} />
            </span>
        ),
    }
    const columns: readonly ResourceTableColumn<AdminCommentRecord>[] = [
        {
            key: 'comment',
            label: '본문',
            isPriority: true,
            render: ({ comment }) => <span className={`${TEXT_CLASS_NAME} max-w-44 md:max-w-96`}>{comment}</span>,
        },
        {
            key: 'post',
            label: '글',
            render: ({ postId, postTitle }) => {
                const title = getPostTitle(postTitle)
                if (postTitle === null) return <span className='text-muted-foreground'>{title}</span>

                return (
                    <span className='flex items-center gap-1'>
                        <a
                            href={createArticleHref(blogOrigin, postId)}
                            target='_blank'
                            rel='noopener noreferrer'
                            title={title}
                            className={`${TEXT_CLASS_NAME} max-w-56 underline-offset-4 hover:underline`}>
                            {title}
                        </a>
                        {query.postId === undefined ? (
                            <Button asChild variant='ghost' size='icon-xs' className='shrink-0 text-muted-foreground'>
                                <Link
                                    href={createListHref(COMMENT_LIST_PATH, query, { postId })}
                                    aria-label={`${title} 이 글의 댓글만`}
                                    title='이 글의 댓글만'
                                    scroll={false}
                                    prefetch={false}>
                                    <ListFilter aria-hidden='true' />
                                </Link>
                            </Button>
                        ) : null}
                    </span>
                )
            },
        },
        {
            key: 'author',
            label: '작성자',
            render: (comment) =>
                comment.userEmail === null ? (
                    <span className='text-muted-foreground'>{getAuthorName(comment)}</span>
                ) : (
                    <UserCell userId={comment.userId} email={comment.userEmail} canOpenUsers={canOpenUsers} />
                ),
        },
        { key: 'status', label: '상태', isPriority: true, render: (comment) => <StatusBadge {...getCommentStatus(comment)} /> },
        { key: 'createdAt', label: '쓴 시각', render: ({ createdAt }) => <Timestamp value={createdAt} /> },
        ...(canManage ? [menuColumn] : []),
    ]

    return (
        <>
            <ConsolePage
                title='댓글'
                scrollKey={createListSearch(query)}
                toolbar={<CommentToolbar {...toolbarProps} firstEmail={comments[0]?.userEmail} />}
                bottom={<ListFooter {...address} pagination={pagination} />}>
                <div ref={contentRef} className='flex grow flex-col'>
                    <ResourceTable
                        {...address}
                        label='댓글 목록'
                        columns={columns}
                        rows={isPastEnd ? undefined : comments}
                        getRowId={({ commentId }) => commentId.toString()}
                        getRowName={(comment) => `${getAuthorName(comment)}의 댓글 ${comment.commentId}`}
                        empty={{ title: '댓글이 없습니다', icon: <MessageSquareText /> }}
                        onRetry={() => router.refresh()}
                        onQuickView={handleQuickView}
                    />
                </div>
            </ConsolePage>
            {quickViewComment ? (
                <CommentQuickView
                    comment={quickViewComment}
                    blogOrigin={blogOrigin}
                    canOpenUsers={canOpenUsers}
                    isOpen={isQuickViewOpen}
                    onOpenChange={setIsQuickViewOpen}
                />
            ) : null}
            <ConfirmDialog
                open={isDeleteOpen}
                onOpenChange={setIsDeleteOpen}
                title='댓글을 삭제할까요?'
                description={
                    deleteTarget
                        ? `${deleteTarget.userEmail ?? getAuthorName(deleteTarget)}: "${createExcerpt(deleteTarget.comment)}" 댓글이 사라지고 되돌릴 수 없습니다.`
                        : ''
                }
                cancelLabel='취소'
                confirmLabel='삭제'
                pendingLabel='삭제 중'
                onConfirm={handleDelete}
                onCloseAutoFocus={handleDeleteCloseFocus}
            />
        </>
    )
}
