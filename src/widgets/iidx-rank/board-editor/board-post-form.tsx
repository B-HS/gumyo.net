'use client'

import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { toast } from 'sonner'
import { Badge } from '@sharpening/core/components/badge'
import { BOARD_RICH_TEXT_POLICY } from '@entities/iidx-rank/board/board-rich-text-policy'
import {
    BOARD_POST_KIND,
    BOARD_POST_TITLE_MAX_LENGTH,
    BoardPostKindSchema,
    type PostCreateInput,
    RICH_TEXT_MAX_IMAGES,
} from '@entities/iidx-rank/board/board.dto'
import { FILE_UPLOAD_RULES, UploadResponseSchema } from '@entities/iidx-rank/file/file.dto'
import { uploadImage } from '@entities/upload/upload.api'
import { PostForm, type PostFormValues } from '@features/board/post-form'
import type { RichTextImageUpload } from '@features/rich-text/rich-text-editor.type'
import { BYTES_PER_MEGABYTE } from '@shared/constants/file-size'
import { Link } from '@shared/i18n/navigation'
import { getApiErrorCode } from '@shared/iidx-rank/lib/get-api-error-code'
import { getUploadErrorKey } from '@shared/iidx-rank/lib/get-upload-error-key'
import { getImageFileIssue } from '@shared/lib/image-file'
import { getRichTextImageSources, isRichTextEmpty, type RichTextDocument } from '@shared/lib/rich-text/rich-text-document'

type BoardPostFormProps = {
    defaultValues: PostCreateInput
    kindField: 'select' | 'readOnly' | 'hidden'
    submitError: string | undefined
    submitLabel: string
    cancelHref: string
    onSubmit: (input: PostCreateInput) => Promise<void>
}

type ImageRejectReason = Parameters<RichTextImageUpload['onReject']>[0]

const BOARD_FILE_PURPOSE = 'board'
const BOARD_IMAGE_RULE = FILE_UPLOAD_RULES[BOARD_FILE_PURPOSE]
const IMAGE_MAX_MEGABYTES = BOARD_IMAGE_RULE.maxBytes / BYTES_PER_MEGABYTE
const EMPTY_FILE_TOAST_ID = 'board-image-empty'
const UPLOAD_ERROR_TOAST_ID = 'board-image-upload-error'
const UPLOAD_ERROR_REJECT_REASONS = new Map<string, ImageRejectReason>([
    ['PAYLOAD_TOO_LARGE', 'size'],
    ['UNSUPPORTED_MEDIA_TYPE', 'type'],
])

export const BoardPostForm: FC<BoardPostFormProps> = ({ defaultValues, kindField, submitError, submitLabel, cancelHref, onSubmit }) => {
    const [uploadingCount, setUploadingCount] = useState(0)
    const t = useTranslations()

    const rejectMessages: Record<ImageRejectReason, string> = {
        type: t('board.imageTypeError'),
        size: t('board.imageSizeError', { megabytes: IMAGE_MAX_MEGABYTES }),
        count: t('board.imageCountError', { max: RICH_TEXT_MAX_IMAGES }),
    }

    const validateBody = (body: RichTextDocument) => {
        if (isRichTextEmpty(body)) return t('board.contentRequired')

        const hasForeignImage = getRichTextImageSources(body).some((source) => BOARD_RICH_TEXT_POLICY.resolveImageSource(source) === null)
        return hasForeignImage ? t('board.contentForeignImage') : null
    }

    const handleImageUpload = async (file: File) => {
        if (getImageFileIssue(file, BOARD_IMAGE_RULE) === 'empty') {
            toast.error(t('common.emptyFile'), { id: EMPTY_FILE_TOAST_ID })
            return null
        }

        setUploadingCount((count) => count + 1)

        try {
            const { url } = await uploadImage(file, BOARD_FILE_PURPOSE, UploadResponseSchema)
            return url
        } catch (error) {
            const rejectReason = UPLOAD_ERROR_REJECT_REASONS.get(getApiErrorCode(error))
            const uploadErrorKey = getUploadErrorKey(error)

            toast.error(t('board.imageUploadError'), {
                id: UPLOAD_ERROR_TOAST_ID,
                description: rejectReason ? rejectMessages[rejectReason] : uploadErrorKey && t(uploadErrorKey),
            })
            return null
        } finally {
            setUploadingCount((count) => count - 1)
        }
    }

    const handleSubmit = async ({ title, body, option }: PostFormValues) => {
        try {
            await onSubmit({ kind: BoardPostKindSchema.catch(defaultValues.kind).parse(option), title, content: body })
            return true
        } catch {
            return false
        }
    }

    return (
        <div className='flex min-w-0 grow flex-col md:h-0 md:min-h-96'>
            <PostForm
                defaultValues={{ title: defaultValues.title, body: defaultValues.content, option: defaultValues.kind }}
                labels={{
                    title: t('board.titleLabel'),
                    titlePlaceholder: t('board.titlePlaceholder'),
                    titleRequired: t('board.titleRequired'),
                    titleTooLong: t.raw('board.titleTooLong'),
                    titleCount: t('board.titleLength'),
                    body: t('board.contentLabel'),
                    submit: submitLabel,
                    submitting: t('board.postSubmitting'),
                    cancel: t('ui.cancel'),
                    unsaved: t('board.discardConfirmTitle'),
                    leave: {
                        title: t('board.discardConfirmTitle'),
                        description: t('board.discardConfirmDescription'),
                        confirm: t('board.discardConfirm'),
                        cancel: t('board.discardCancel'),
                    },
                }}
                titleMaxLength={BOARD_POST_TITLE_MAX_LENGTH}
                optionField={
                    kindField === 'select'
                        ? {
                              label: t('board.kindLabel'),
                              items: [
                                  { value: BOARD_POST_KIND.GENERAL, label: t('board.kindGeneral') },
                                  { value: BOARD_POST_KIND.NOTICE, label: t('board.kindNotice') },
                              ],
                          }
                        : undefined
                }
                optionBadge={kindField === 'readOnly' ? <Badge variant='secondary'>{t('board.kindNotice')}</Badge> : undefined}
                bodyHint={t('board.imageHint', { megabytes: IMAGE_MAX_MEGABYTES, max: RICH_TEXT_MAX_IMAGES })}
                validateBody={validateBody}
                editor={{
                    policy: BOARD_RICH_TEXT_POLICY,
                    imageUpload: {
                        mimeTypes: BOARD_IMAGE_RULE.mimeTypes,
                        maxBytes: BOARD_IMAGE_RULE.maxBytes,
                        isUploading: uploadingCount > 0,
                        upload: handleImageUpload,
                        onReject: (reason) => toast.error(rejectMessages[reason], { id: reason }),
                    },
                    labels: {
                        toolbar: t('board.editorToolbar'),
                        loading: t('board.editorLoading'),
                        uploading: t('board.editorImageUploading'),
                        uploadDisabled: t('board.editorImageUnavailable'),
                        image: t('board.editorImage'),
                        imageText: t('board.editorImageShort'),
                        status: {
                            status: t('board.editorStatus'),
                            characters: t('board.editorStatusCharacters'),
                            images: t('board.editorImageShort'),
                        },
                        actions: {
                            undo: t('board.editorUndo'),
                            redo: t('board.editorRedo'),
                            bold: t('board.editorBold'),
                            italic: t('board.editorItalic'),
                            underline: t('board.editorUnderline'),
                            strike: t('board.editorStrike'),
                            headingLarge: t('board.editorHeadingLarge'),
                            headingSmall: t('board.editorHeadingSmall'),
                            bulletList: t('board.editorBulletList'),
                            orderedList: t('board.editorOrderedList'),
                            blockquote: t('board.editorBlockquote'),
                            codeBlock: t('board.editorCodeBlock'),
                            unlink: t('board.editorLinkRemove'),
                        },
                        link: {
                            trigger: t('board.editorLink'),
                            title: t('board.editorLink'),
                            description: t('board.editorLinkDescription'),
                            field: t('board.editorLinkLabel'),
                            placeholder: t('board.editorLinkPlaceholder'),
                            invalid: t('board.editorLinkInvalid'),
                            cancel: t('ui.cancel'),
                            apply: t('board.editorLinkApply'),
                        },
                        imageAlt: {
                            trigger: t('board.editorImageAlt'),
                            field: t('board.editorImageAltLabel'),
                            hint: t.raw('board.editorImageAltHint'),
                            cancel: t('ui.cancel'),
                            apply: t('board.editorImageAltApply'),
                        },
                    },
                }}
                submitError={submitError}
                cancelHref={cancelHref}
                linkComponent={Link}
                onSubmit={handleSubmit}
            />
        </div>
    )
}
