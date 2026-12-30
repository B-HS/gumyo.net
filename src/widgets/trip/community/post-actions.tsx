'use client'

import { Ban, Ellipsis, Flag, PenLine, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { useDeletePost } from '@entities/trip/community/community.query'
import type { PostDetailView } from '@entities/trip/community/community.type'
import { BlockUserDialog } from '@features/trip/report/block-user-dialog'
import { ReportDialog } from '@features/trip/report/report-dialog'
import { Link, useRouter } from '@shared/i18n/navigation'
import { canManageContent, isAuthor, type ContentViewer } from '@shared/lib/content-permission'
import { BOARDS_PATH } from '@shared/trip/constants/route'
import { ActionMenu, type ActionMenuItem } from '@shared/ui/action-menu'
import { BarButton } from '@shared/ui/bar-button'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'

export type PostActionsProps = {
    post: Pick<PostDetailView, 'id' | 'author' | 'boardKey'>
    viewer: ContentViewer
}

type Dialog = 'report' | 'block' | 'delete'

/**
 * Cells at the end of the title bar of a post. An administrator can delete the post of someone else but not edit it.
 */
export const PostActions: FC<PostActionsProps> = ({ post, viewer }) => {
    const [openDialog, setOpenDialog] = useState<Dialog | null>(null)
    const t = useTranslations('community')
    const tUi = useTranslations('ui')
    const router = useRouter()
    const { mutateAsync: deletePost } = useDeletePost()

    const isOwnPost = isAuthor(viewer, post.author.id)
    const getDialogProps = (dialog: Dialog) => ({
        open: openDialog === dialog,
        onOpenChange: (isOpen: boolean) => setOpenDialog(isOpen ? dialog : null),
    })

    const handleDelete = async () => {
        try {
            const { boardKey } = await deletePost(post.id)
            router.push(`${BOARDS_PATH}/${boardKey}`)
            return true
        } catch {
            return false
        }
    }

    const moderationItems: ActionMenuItem[] = [
        { key: 'report', label: t('moderation.report'), icon: <Flag />, onSelect: () => setOpenDialog('report') },
        { key: 'block', label: t('moderation.block'), icon: <Ban />, onSelect: () => setOpenDialog('block') },
    ]
    const deleteItem: ActionMenuItem = {
        key: 'delete',
        label: t('post.delete'),
        icon: <Trash2 />,
        isDestructive: true,
        onSelect: () => setOpenDialog('delete'),
    }
    const items = [...(isOwnPost ? [] : moderationItems), ...(canManageContent(viewer, post.author.id) ? [deleteItem] : [])]

    return (
        <>
            <ActionMenu
                label={t('post.manage')}
                contentClassName='min-w-44'
                items={items}
                trigger={
                    <BarIconButton label={`${t('post.manage')}: ${items.map(({ label }) => label).join(', ')}`} isWide>
                        <Ellipsis aria-hidden='true' />
                    </BarIconButton>
                }
            />
            {isOwnPost ? (
                <BarButton
                    label={t('post.edit')}
                    aria-label={t('post.formEditTitle')}
                    icon={<PenLine />}
                    isCollapsible
                    href={`${BOARDS_PATH}/${post.boardKey}/${post.id}/edit`}
                    linkComponent={Link}
                />
            ) : null}
            <ConfirmDialog
                {...getDialogProps('delete')}
                title={t('post.deleteTitle')}
                description={t('post.deleteDescription')}
                cancelLabel={tUi('cancel')}
                confirmLabel={t('post.delete')}
                pendingLabel={t('post.deleting')}
                onConfirm={handleDelete}
            />
            <ReportDialog {...getDialogProps('report')} target={{ kind: 'post', targetId: post.id }} />
            <BlockUserDialog {...getDialogProps('block')} userId={post.author.id} refetchType='none' onBlocked={() => router.refresh()} />
        </>
    )
}
