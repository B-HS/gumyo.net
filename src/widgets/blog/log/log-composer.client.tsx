'use client'

import { useQueryClient } from '@tanstack/react-query'
import { type FC, use, useRef, useState } from 'react'
import { toast } from 'sonner'
import { useViewer } from '@entities/auth/session.query'
import { useUploadBlogImages } from '@entities/blog-image/blog-image.query'
import { BLOG_IMAGE_FILE_RULE, type UploadedBlogImage } from '@entities/blog-image/blog-image.schema'
import { createMessageAction } from '@entities/blog-message/blog-message.action'
import { messageTimelineQueryOptions } from '@entities/blog-message/blog-message.client'
import type { MessageCreateRequest } from '@entities/blog-message/blog-message.schema'
import {
    IMAGE_FILE_ISSUE_MESSAGE,
    IMAGE_UPLOAD_ERROR_FALLBACK,
    IMAGE_UPLOAD_ERROR_MESSAGE,
} from '@features/blog/image-upload/image-upload-message.constant'
import { LogComposerForm } from '@features/blog/log/log-composer-form'
import { LogFeedContext } from '@features/blog/log/log-feed-context.client'
import { LOG_PUBLISH_ERROR_FALLBACK, LOG_PUBLISH_ERROR_MESSAGE, LOG_RESEND_ERROR_CODE, LOG_TOAST } from '@features/blog/log/log-feed.constant'
import { getLogAvatarUrl } from '@features/blog/log/to-log-entry'
import { runServerAction, unwrapActionResult } from '@shared/api/action-result'
import { ApiError, getErrorMessage } from '@shared/api/api-error'
import { useToastMutation } from '@shared/hooks/use-toast-mutation'
import { getImageFileIssue } from '@shared/lib/image-file'

type LogDraft = Pick<MessageCreateRequest, 'body' | 'imageIds'>

type LogAttempt = LogDraft & { id: string }

const FRESH_STALE_TIME_MS = 0

const isSameDraft = (previous: LogDraft, next: LogDraft) =>
    previous.body === next.body &&
    previous.imageIds.length === next.imageIds.length &&
    previous.imageIds.every((imageId, index) => imageId === next.imageIds[index])

const sendLog = (attempt: LogAttempt) => runServerAction(() => createMessageAction(attempt))

/**
 * Writes a log. The server keeps the first log of an id, so an unchanged log is sent again with the same id.
 * A changed one gets a new id after the newest logs show that the first was not published.
 */
export const LogComposer: FC = () => {
    const unconfirmedRef = useRef<LogAttempt | null>(null)

    const [attachments, setAttachments] = useState<UploadedBlogImage[]>([])

    const viewer = useViewer()
    const queryClient = useQueryClient()
    const { resetAppended } = use(LogFeedContext)
    const uploadMutation = useUploadBlogImages()

    const isPublished = async (id: string) => {
        try {
            const { content } = await queryClient.fetchQuery({
                ...messageTimelineQueryOptions(),
                staleTime: FRESH_STALE_TIME_MS,
                networkMode: 'always',
            })
            return content.some((message) => message.id === id)
        } catch {
            throw new ApiError(LOG_RESEND_ERROR_CODE.CHECK_FAILED)
        }
    }

    const pickLogId = async (draft: LogDraft) => {
        const unconfirmed = unconfirmedRef.current
        if (unconfirmed === null) return crypto.randomUUID()
        if (isSameDraft(unconfirmed, draft)) return unconfirmed.id
        if (!(await isPublished(unconfirmed.id))) return crypto.randomUUID()

        unconfirmedRef.current = null
        await sendLog(unconfirmed)
        resetAppended()
        throw new ApiError(LOG_RESEND_ERROR_CODE.ALREADY_PUBLISHED)
    }

    const publishMutation = useToastMutation({
        mutationFn: async (draft: LogDraft) => {
            const attempt = { ...draft, id: await pickLogId(draft) }
            unconfirmedRef.current = attempt
            const published = unwrapActionResult(await sendLog(attempt))
            unconfirmedRef.current = null
            return published
        },
        successMessage: LOG_TOAST.PUBLISHED,
        toErrorMessage: (error) => getErrorMessage(error, LOG_PUBLISH_ERROR_MESSAGE, LOG_PUBLISH_ERROR_FALLBACK),
        onSuccess: () => {
            setAttachments([])
            resetAppended()
        },
    })

    const handlePublish = async (body: string) => {
        const [result] = await Promise.allSettled([publishMutation.mutateAsync({ body, imageIds: attachments.map(({ id }) => id) })])
        return result.status === 'fulfilled'
    }

    const handleSelectFiles = async (files: File[]) => {
        const issue = files.map((file) => getImageFileIssue(file, BLOG_IMAGE_FILE_RULE)).find((item) => item !== null)
        if (issue) {
            toast.error(IMAGE_FILE_ISSUE_MESSAGE[issue])
            return
        }

        const { uploaded, errors } = await uploadMutation.mutateAsync(files)
        if (uploaded.length > 0) {
            setAttachments((previous) => [...previous, ...uploaded])
            toast.success(LOG_TOAST.UPLOADED(uploaded.length))
        }
        if (errors.length > 0) toast.error(getErrorMessage(errors[0], IMAGE_UPLOAD_ERROR_MESSAGE, IMAGE_UPLOAD_ERROR_FALLBACK))
    }

    if (viewer.status !== 'admin') return null

    return (
        <LogComposerForm
            authorName={viewer.user.name}
            avatarUrl={getLogAvatarUrl(viewer.user)}
            attachments={attachments}
            isUploading={uploadMutation.isPending}
            onSelectFiles={handleSelectFiles}
            onRemoveAttachment={(imageId) => setAttachments((previous) => previous.filter(({ id }) => id !== imageId))}
            onPublish={handlePublish}
        />
    )
}
