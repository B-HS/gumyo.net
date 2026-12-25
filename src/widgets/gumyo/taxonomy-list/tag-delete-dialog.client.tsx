'use client'

import type { FC } from 'react'
import { deleteTagAction } from '@entities/tag/tag.action'
import { getConsoleErrorMessage, isMissing } from '@shared/gumyo/lib/error-message'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { formatCount } from '@shared/ui/format-count'
import type { TagRow } from '@widgets/gumyo/taxonomy-list/taxonomy-row'
import { useTaxonomyMutation } from '@widgets/gumyo/taxonomy-list/use-taxonomy-mutation'

type TagDeleteDialogProps = {
    tag: TagRow
    open: boolean
    onOpenChange: (open: boolean) => void
    onCloseAutoFocus: (event: Event) => void
}

export const TagDeleteDialog: FC<TagDeleteDialogProps> = ({ tag: { id, name, postCount }, ...dialogProps }) => {
    const { mutateAsync: remove } = useTaxonomyMutation({
        action: () => deleteTagAction(id),
        successMessage: ({ removedFromPosts }) => `태그를 삭제했습니다. 글 ${formatCount(removedFromPosts)}개에서 뺐습니다.`,
        toErrorMessage: (error) => getConsoleErrorMessage(error, '태그를 삭제하지 못했습니다.'),
    })

    const handleConfirm = async () => {
        try {
            await remove(undefined)
            return true
        } catch (error) {
            return isMissing(error)
        }
    }

    return (
        <ConfirmDialog
            {...dialogProps}
            title={`'${name}' 태그를 삭제할까요?`}
            description={`공개 글 ${formatCount(postCount)}개에 붙어 있습니다. 공개하지 않은 글에서도 함께 빠지고 되돌릴 수 없습니다.`}
            cancelLabel='취소'
            confirmLabel='삭제'
            onConfirm={handleConfirm}
        />
    )
}
