'use client'

import { useRouter } from 'next/navigation'
import { type FC, useState } from 'react'
import { updatePostFlagsAction } from '@entities/post/post.action'
import { type PostFlag, PostFlags, type PostFlagsProps } from '@features/post-flags/post-flags'
import { callServerAction } from '@shared/api/action-result'
import { getErrorMessage } from '@shared/api/api-error'
import { useToastMutation } from '@shared/hooks/use-toast-mutation'
import { PostDeleteDialog } from '@widgets/post/post-delete-dialog.client'
import { POST_ERROR_MESSAGE } from '@widgets/post/post-error-message.constant'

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

const ERROR_FALLBACK = '포스트를 수정하지 못했습니다. 잠시 뒤 다시 시도해 주세요'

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
            return await callServerAction(() => updatePostFlagsAction(postId, { ...patch, revision: savedRevision }))
        },
        successMessage: '포스트가 수정되었습니다',
        toErrorMessage: (error) => getErrorMessage(error, POST_ERROR_MESSAGE, ERROR_FALLBACK),
        onSuccess: (saved, { flag, isOn }) => {
            setFlags((previous) => ({ ...previous, [flag]: isOn }))
            if (revision !== undefined) setSavedRevision(saved.revision)
            if (flag === 'isHide' && isOn && hiddenRedirectPath) router.replace(hiddenRedirectPath)
        },
    })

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
            <PostDeleteDialog
                open={isDeleteOpen}
                onOpenChange={setIsDeleteOpen}
                postId={postId}
                commentCount={commentCount}
                onDeleted={() => (deletedRedirectPath ? router.replace(deletedRedirectPath) : router.refresh())}
            />
        </>
    )
}
