'use client'

import { useRouter } from 'next/navigation'
import { type FC, useState } from 'react'
import { toast } from 'sonner'
import { useDeleteBlogImage } from '@entities/blog-image/blog-image.query'
import { BLOG_IMAGE_ERROR_CODE } from '@entities/blog-image/blog-image.schema'
import { isApiError, isNotFoundError } from '@shared/api/api-error'
import { UNTITLED_LABEL } from '@shared/gumyo/constants/label'
import { getConsoleErrorMessage } from '@shared/gumyo/lib/error-message'
import { CheckboxField } from '@shared/ui/checkbox-field'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { formatCount } from '@shared/ui/format-count'
import type { ImageListItem } from '@widgets/gumyo/image-list/image-list.type'

type ImageDeleteDialogProps = {
    image: ImageListItem
    isOpen: boolean
    onOpenChange: (isOpen: boolean) => void
    onCloseAutoFocus: (event: Event) => void
}

const ERROR_MESSAGE = { [BLOG_IMAGE_ERROR_CODE.IN_USE]: '그 사이에 쓰는 곳이 생겨 지우지 않았습니다. 다시 확인하세요.' }

const isInUseError = (error: unknown) => isApiError(error) && error.code === BLOG_IMAGE_ERROR_CODE.IN_USE

/** Asks before an image is deleted. One that is in use is deleted only after the viewer has also ticked the box. */
export const ImageDeleteDialog: FC<ImageDeleteDialogProps> = ({ image, isOpen, onOpenChange, onCloseAutoFocus }) => {
    const [isForceChosen, setIsForceChosen] = useState(false)
    const [hasForceError, setHasForceError] = useState(false)

    const router = useRouter()
    const { mutateAsync: remove } = useDeleteBlogImage()

    const { id, name, posts, messageCount } = image
    const isInUse = posts.length > 0 || messageCount > 0

    const handleForceChange = (isChosen: boolean) => {
        setIsForceChosen(isChosen)
        setHasForceError(false)
    }

    const handleOpenChange = (nextIsOpen: boolean) => {
        handleForceChange(false)
        onOpenChange(nextIsOpen)
    }

    const handleConfirm = async () => {
        if (isInUse && !isForceChosen) {
            setHasForceError(true)
            return false
        }

        try {
            await remove({ id, force: isInUse })
        } catch (error) {
            toast.error(getConsoleErrorMessage(error, '이미지를 삭제하지 못했습니다.', ERROR_MESSAGE))
            const isStale = isInUseError(error) || isNotFoundError(error)
            if (isStale) router.refresh()
            return isStale
        }

        toast.success('이미지를 삭제했습니다.')
        router.refresh()
        return true
    }

    return (
        <ConfirmDialog
            open={isOpen}
            onOpenChange={handleOpenChange}
            title='이미지를 삭제할까요?'
            description={
                <span className='wrap-anywhere'>
                    {isInUse
                        ? `${name} · 쓰는 곳이 있습니다. 지우면 그곳에서 이미지가 보이지 않습니다. 되돌릴 수 없습니다.`
                        : `${name} · 쓰는 곳이 없습니다. 되돌릴 수 없습니다.`}
                </span>
            }
            cancelLabel='취소'
            confirmLabel='삭제'
            pendingLabel='삭제 중'
            onConfirm={handleConfirm}
            onCloseAutoFocus={onCloseAutoFocus}>
            {isInUse ? (
                <div className='flex flex-col gap-3.5'>
                    <ul aria-label='쓰는 곳' className='flex list-disc flex-col gap-1 ps-4 text-xs wrap-anywhere'>
                        {posts.map(({ postId, title, isDraft }) => (
                            <li key={postId}>
                                {title || UNTITLED_LABEL}
                                {isDraft ? ' (작업본)' : ''}
                            </li>
                        ))}
                        {messageCount > 0 ? <li>기록 {formatCount(messageCount)}개</li> : null}
                    </ul>
                    <CheckboxField
                        label='그래도 삭제'
                        checked={isForceChosen}
                        error={hasForceError ? '쓰는 곳이 있어도 지우려면 고르세요.' : undefined}
                        onCheckedChange={handleForceChange}
                    />
                </div>
            ) : null}
        </ConfirmDialog>
    )
}
