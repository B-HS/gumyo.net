'use client'

import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { adminDeleteMessageAction, adminRestoreMessageAction } from '@entities/blog-message/blog-message.action'
import { type ActionResult, callServerAction } from '@shared/api/action-result'
import { isNotFoundError } from '@shared/api/api-error'
import { getConsoleErrorMessage } from '@shared/gumyo/lib/error-message'
import { useToastMutation } from '@shared/hooks/use-toast-mutation'

type MessageDeleteOptions = {
    /** Whether the viewer has `message:write`. Without it the toast offers no way back. */
    canRestore: boolean
}

/**
 * Deletes a message without asking, or restores it. The toast of the first offers the second, even after the screen moved on.
 * The actions expire the messages, which draws the list and the open message again.
 */
export const useMessageDelete = ({ canRestore }: MessageDeleteOptions) => {
    const router = useRouter()

    const run = async <Data>(action: () => Promise<ActionResult<Data>>) => {
        try {
            return await callServerAction(action)
        } catch (error) {
            if (isNotFoundError(error)) router.refresh()
            throw error
        }
    }

    const { mutate: restore, isPending: isRestoring } = useToastMutation({
        mutationFn: (messageId: string) => run(() => adminRestoreMessageAction(messageId)),
        successMessage: '메시지를 되살렸습니다.',
        toErrorMessage: (error) => getConsoleErrorMessage(error, '메시지를 되살리지 못했습니다.'),
    })
    const { mutate: remove, isPending: isRemoving } = useToastMutation({
        mutationFn: (messageId: string) => run(() => adminDeleteMessageAction(messageId)),
        toErrorMessage: (error) => getConsoleErrorMessage(error, '메시지를 삭제하지 못했습니다.'),
        onSuccess: (_, messageId) =>
            void toast.success(
                '메시지를 삭제했습니다.',
                canRestore ? { action: { label: '되돌리기', onClick: () => restore(messageId) } } : undefined,
            ),
    })

    return { remove, restore, isBusy: isRemoving || isRestoring }
}
