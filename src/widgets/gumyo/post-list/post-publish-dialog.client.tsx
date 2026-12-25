'use client'

import { useRouter } from 'next/navigation'
import type { FC } from 'react'
import { z } from 'zod'
import { setPostPublishedAction } from '@entities/post/post.action'
import type { AdminPostListItem } from '@entities/post/post-admin.schema'
import { runServerAction, unwrapActionResult } from '@shared/api/action-result'
import { isApiError } from '@shared/api/api-error'
import { useConsoleMutation } from '@shared/gumyo/hooks/use-console-mutation'
import { getConsoleErrorMessage, isMissing } from '@shared/gumyo/lib/error-message'
import { ConfirmDialog, type ConfirmDialogProps } from '@shared/ui/confirm-dialog'
import { getPostTitle } from '@widgets/gumyo/post-list/post-label.constant'

export type PostPublishChange = 'publish' | 'unschedule' | 'takeDown'

type PostPublishDialogProps = Pick<ConfirmDialogProps, 'onCloseAutoFocus'> & {
    post: AdminPostListItem
    change: PostPublishChange
    isOpen: boolean
    onOpenChange: (isOpen: boolean) => void
}

const CHANGE_TEXT = {
    publish: { question: '글을 공개할까요?', confirm: '공개', success: '글을 공개했습니다.', failure: '글을 공개하지 못했습니다.' },
    unschedule: {
        question: '글의 예약을 취소할까요?',
        confirm: '예약 취소',
        success: '예약을 취소했습니다.',
        failure: '예약을 취소하지 못했습니다.',
    },
    takeDown: { question: '글을 내릴까요?', confirm: '내리기', success: '글을 내렸습니다.', failure: '글을 내리지 못했습니다.' },
} as const satisfies Record<PostPublishChange, Record<'question' | 'confirm' | 'success' | 'failure', string>>

const REQUIRED_FIELD_LABEL = new Map([
    ['title', '제목'],
    ['description', '본문'],
    ['categoryId', '카테고리'],
])

const missingFieldsSchema = z.object({ fields: z.array(z.object({ path: z.string() })) })

const listMissingFields = (error: unknown) => {
    const parsed = missingFieldsSchema.safeParse(isApiError(error) ? error.details : undefined)
    return parsed.success ? parsed.data.fields.flatMap(({ path }) => REQUIRED_FIELD_LABEL.get(path) ?? []) : []
}

const getDescription = (change: PostPublishChange, { hasDraft, isHide }: AdminPostListItem) => {
    if (change === 'publish') return isHide ? '숨긴 글이라 공개해도 숨김을 풀 때까지 방문자에게 보이지 않습니다.' : '방문자가 바로 볼 수 있습니다.'
    if (change === 'unschedule') return '예약한 공개일이 지워지고 초안이 됩니다.'
    return hasDraft ? '작업본이 글에 합쳐지고 초안이 됩니다.' : '방문자가 볼 수 없게 되고 초안이 됩니다.'
}

/** Asks before a post is published, taken off its schedule or taken down. */
export const PostPublishDialog: FC<PostPublishDialogProps> = ({ post, change, isOpen, onOpenChange, onCloseAutoFocus }) => {
    const router = useRouter()

    const text = CHANGE_TEXT[change]
    const { mutateAsync: setPublished } = useConsoleMutation({
        mutationFn: async () => unwrapActionResult(await runServerAction(() => setPostPublishedAction(post.postId, change === 'publish'))),
        successMessage: text.success,
        toErrorMessage: (error) => {
            const missingFields = listMissingFields(error)
            return missingFields.length > 0
                ? `공개하려면 채워야 합니다: ${missingFields.join(', ')}. blog 에서 편집하세요.`
                : getConsoleErrorMessage(error, text.failure)
        },
    })

    const handleConfirm = async () => {
        try {
            await setPublished()
            return true
        } catch (error) {
            if (isMissing(error)) router.refresh()
            return isMissing(error) || listMissingFields(error).length > 0
        }
    }

    return (
        <ConfirmDialog
            open={isOpen}
            onOpenChange={onOpenChange}
            title={`'${getPostTitle(post)}' ${text.question}`}
            description={getDescription(change, post)}
            cancelLabel='닫기'
            confirmLabel={text.confirm}
            isDestructive={change === 'takeDown'}
            onConfirm={handleConfirm}
            onCloseAutoFocus={onCloseAutoFocus}
        />
    )
}
