'use client'

import { useRouter } from 'next/navigation'
import { type FC, useState } from 'react'
import { deletePostAction, updatePostFlagsAction } from '@entities/post/post.action'
import { type PostFlag, PostFlags, type PostFlagsProps } from '@features/post-flags/post-flags'
import { runServerAction, unwrapActionResult } from '@shared/api/action-result'
import { getErrorMessage, RETRY_LATER_ERROR_MESSAGE } from '@shared/api/api-error'
import { useToastMutation } from '@shared/hooks/use-toast-mutation'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { formatCount } from '@shared/ui/format-count'

type FlagValues = PostFlagsProps['flags']

type FlagChange = { flag: PostFlag; isOn: boolean }

export type PostAdminMenuProps = Pick<PostFlagsProps, 'extraItems'> & {
    postId: number
    initialFlags: FlagValues
    commentCount: number
    revision?: string
    deletedRedirectPath?: string
    hiddenRedirectPath?: string
}

const FLAG_LABELS = {
    isNotice: { on: '공지 해제', off: '공지로 고정' },
    isComment: { on: '댓글 닫기', off: '댓글 열기' },
    isHide: { on: '숨김 해제', off: '숨기기' },
} as const satisfies PostFlagsProps['labels']['flags']

const POST_MISSING_MESSAGE = '이미 삭제되었거나 없는 글입니다'
const ERROR_FALLBACK = '포스트를 수정하지 못했습니다. 잠시 뒤 다시 시도해 주세요'
const ERROR_MESSAGE = {
    ...RETRY_LATER_ERROR_MESSAGE,
    UNAUTHORIZED: '로그인이 풀렸습니다. 다시 로그인해 주세요',
    FORBIDDEN: '관리자만 할 수 있는 작업입니다',
    BLOG_POST_NOT_FOUND: POST_MISSING_MESSAGE,
    NOT_FOUND: POST_MISSING_MESSAGE,
    BLOG_POST_CONFLICT: '다른 곳에서 이 글이 바뀌었습니다. 새로고침한 뒤 다시 시도해 주세요',
    VALIDATION_ERROR: '요청 값이 올바르지 않습니다',
    NETWORK: '서버에 연결하지 못했습니다. 네트워크를 확인해 주세요',
} as const

const toErrorMessage = (error: Error) => getErrorMessage(error, ERROR_MESSAGE, ERROR_FALLBACK)

/**
 * Manage menu of a post, connected to the server. The caller checks that the viewer may manage posts.
 * Without `deletedRedirectPath` a deletion refreshes the current screen, and without `hiddenRedirectPath` hiding stays on it.
 * With `revision` a save fails when the post was changed elsewhere. A new `revision` from the caller replaces the flags shown here.
 */
export const PostAdminMenu: FC<PostAdminMenuProps> = ({
    postId,
    initialFlags,
    commentCount,
    revision,
    deletedRedirectPath,
    hiddenRedirectPath,
    extraItems,
}) => {
    const [flags, setFlags] = useState(initialFlags)
    const [receivedRevision, setReceivedRevision] = useState(revision)
    const [savedRevision, setSavedRevision] = useState(revision)
    const [isDeleteOpen, setIsDeleteOpen] = useState(false)

    const router = useRouter()

    if (revision !== receivedRevision) {
        setReceivedRevision(revision)
        setSavedRevision(revision)
        setFlags(initialFlags)
    }

    const flagMutation = useToastMutation({
        mutationFn: async ({ flag, isOn }: FlagChange) => {
            const patch: Partial<FlagValues> = { [flag]: isOn }
            return unwrapActionResult(await runServerAction(() => updatePostFlagsAction(postId, { ...patch, revision: savedRevision })))
        },
        successMessage: '포스트가 수정되었습니다',
        toErrorMessage,
        onSuccess: (saved, { flag, isOn }) => {
            setFlags((previous) => ({ ...previous, [flag]: isOn }))
            if (revision !== undefined) setSavedRevision(saved.revision)
            if (flag === 'isHide' && isOn && hiddenRedirectPath) router.replace(hiddenRedirectPath)
        },
    })

    const deleteMutation = useToastMutation({
        mutationFn: async () => unwrapActionResult(await runServerAction(() => deletePostAction(postId))),
        successMessage: '포스트가 삭제되었습니다',
        toErrorMessage,
        onSuccess: () => (deletedRedirectPath ? router.replace(deletedRedirectPath) : router.refresh()),
    })

    const handleConfirmDelete = async () => {
        await Promise.allSettled([deleteMutation.mutateAsync()])
    }

    return (
        <>
            <PostFlags
                labels={{ trigger: '글 관리 더보기', heading: `글 관리 #${postId}`, saving: '저장 중', delete: '삭제', flags: FLAG_LABELS }}
                flags={flags}
                pendingFlag={flagMutation.isPending ? flagMutation.variables.flag : null}
                extraItems={extraItems}
                onToggle={(flag) => flagMutation.mutate({ flag, isOn: !flags[flag] })}
                onRequestDelete={() => setIsDeleteOpen(true)}
            />
            <ConfirmDialog
                open={isDeleteOpen}
                onOpenChange={setIsDeleteOpen}
                title='글 삭제'
                description={
                    <>
                        이 글과 댓글 <span className='font-mono tabular-nums'>{formatCount(commentCount)}</span>개가 삭제됩니다. 삭제한 글은 되돌릴 수
                        없습니다.
                    </>
                }
                cancelLabel='취소'
                confirmLabel='삭제'
                pendingLabel='삭제 중'
                onConfirm={handleConfirmDelete}
            />
        </>
    )
}
