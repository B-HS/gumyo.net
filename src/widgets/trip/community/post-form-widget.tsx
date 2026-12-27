'use client'

import { useTranslations } from 'next-intl'
import { useState, type FC } from 'react'
import { toast } from 'sonner'
import { COMMUNITY_RICH_TEXT_POLICY } from '@entities/trip/community/community-rich-text-policy'
import { useCreatePost, useUpdatePost } from '@entities/trip/community/community.query'
import type { Board, PostDetail } from '@entities/trip/community/community.type'
import { postBodySchema } from '@entities/trip/community/community.validate'
import { useTripList } from '@entities/trip/trip/trip.query'
import { IMAGE_FILE_ISSUE_MESSAGE } from '@entities/trip/upload/upload-issue'
import { useUploadImage } from '@entities/trip/upload/upload.query'
import { PageFrame } from '@features/app-shell/page-frame'
import { PostForm, type PostFormValues } from '@features/board/post-form'
import type { RichTextImageUpload } from '@features/rich-text/rich-text-editor.type'
import { Link, useRouter } from '@shared/i18n/navigation'
import { EMPTY_RICH_TEXT_DOCUMENT, type RichTextDocument } from '@shared/lib/rich-text/rich-text-document'
import { POST_TITLE_MAX_LENGTH, RATING_MAX, RATING_MIN, REVIEW_BOARD_KIND } from '@shared/trip/constants/community'
import { BOARDS_PATH } from '@shared/trip/constants/route'
import { UPLOAD_RULE } from '@shared/trip/constants/upload'
import { translateMessage } from '@shared/trip/lib/message-key'

export type PostFormWidgetProps = { isUploadEnabled: boolean } & (
    | { mode: 'create'; board: Pick<Board, 'key' | 'kind'> }
    | { mode: 'edit'; post: Pick<PostDetail, 'id' | 'title' | 'body' | 'board' | 'tripId' | 'trip' | 'rating'> }
)

const UPLOAD_KIND = 'post'
const NO_POST_ID = ''
const NO_LABEL = ''
const EMPTY_VALUES: PostFormValues = { title: '', body: EMPTY_RICH_TEXT_DOCUMENT, option: null, secondOption: null }
const RATINGS = Array.from({ length: RATING_MAX - RATING_MIN + 1 }, (_, index) => RATING_MAX - index)
const REJECT_MESSAGE = {
    type: IMAGE_FILE_ISSUE_MESSAGE.unsupportedType,
    size: IMAGE_FILE_ISSUE_MESSAGE.tooLarge,
    count: 'validation.tooLarge',
} as const satisfies Record<Parameters<RichTextImageUpload['onReject']>[0], string>

export const PostFormWidget: FC<PostFormWidgetProps> = ({ isUploadEnabled, ...props }) => {
    const [uploadingCount, setUploadingCount] = useState(0)
    const t = useTranslations()
    const router = useRouter()
    const post = props.mode === 'edit' ? props.post : null
    const board = props.mode === 'edit' ? props.post.board : props.board
    const boardPath = `${BOARDS_PATH}/${board.key}`
    const { data: trips = [] } = useTripList()
    const { mutateAsync: uploadImage } = useUploadImage(UPLOAD_KIND)
    const { mutateAsync: createPost } = useCreatePost()
    const { mutateAsync: updatePost } = useUpdatePost(post?.id ?? NO_POST_ID)

    const linkedTrip = post?.trip && !trips.some(({ id }) => id === post.tripId) ? [post.trip] : []
    const tripItems = [...trips, ...linkedTrip].map(({ id, title }) => ({ value: id, label: title }))

    const validateBody = (body: RichTextDocument) => {
        const { error } = postBodySchema.safeParse(body)
        const [issue] = error?.issues ?? []
        return issue ? translateMessage(t, issue.message) : null
    }

    const handleImageUpload = async (file: File) => {
        setUploadingCount((count) => count + 1)

        try {
            const { url } = await uploadImage(file)
            return url
        } catch {
            return null
        } finally {
            setUploadingCount((count) => count - 1)
        }
    }

    const handleSubmit = async ({ title, body, option, secondOption }: PostFormValues) => {
        const values = { title, body, tripId: option, rating: secondOption ? Number(secondOption) : null }

        try {
            const saved = props.mode === 'edit' ? await updatePost(values) : await createPost({ ...values, boardKey: board.key })
            router.push(`${BOARDS_PATH}/${saved.boardKey}/${saved.id}`)
            return true
        } catch {
            return false
        }
    }

    return (
        <PageFrame
            title={post ? t('community.post.formEditTitle') : t('community.post.formCreateTitle')}
            description={t('community.post.formDescription')}>
            <div className='flex min-w-0 grow flex-col md:h-0 md:min-h-96'>
                <PostForm
                    defaultValues={
                        post
                            ? { title: post.title, body: post.body, option: post.tripId, secondOption: post.rating?.toString() ?? null }
                            : EMPTY_VALUES
                    }
                    labels={{
                        title: t('community.post.titleLabel'),
                        titleRequired: t('validation.titleRequired'),
                        titleTooLong: t('validation.titleTooLong'),
                        titleCount: t('community.post.titleCount'),
                        body: t('community.post.bodyLabel'),
                        submit: t('community.post.submit'),
                        submitting: t('community.post.submitting'),
                        cancel: t('community.post.cancel'),
                        unsaved: t('saveBar.dirty'),
                        leave: {
                            title: t('saveBar.leaveTitle'),
                            description: t('saveBar.leaveDescription'),
                            confirm: t('saveBar.leaveConfirm'),
                            cancel: t('saveBar.leaveCancel'),
                        },
                    }}
                    titleMaxLength={POST_TITLE_MAX_LENGTH}
                    optionField={{
                        label: t('community.post.tripLabel'),
                        items: [{ value: null, label: t('community.post.tripPlaceholder') }, ...tripItems],
                    }}
                    secondOptionField={
                        board.kind === REVIEW_BOARD_KIND
                            ? {
                                  label: t('community.rating.label'),
                                  items: [
                                      { value: null, label: t('community.rating.none') },
                                      ...RATINGS.map((rating) => ({
                                          value: String(rating),
                                          label: t('community.rating.option', { rating }),
                                      })),
                                  ],
                              }
                            : undefined
                    }
                    bodyHint={isUploadEnabled ? undefined : t('richEditor.uploadDisabled')}
                    validateBody={validateBody}
                    editor={{
                        policy: COMMUNITY_RICH_TEXT_POLICY,
                        imageUpload: isUploadEnabled
                            ? {
                                  mimeTypes: UPLOAD_RULE.mimeTypes,
                                  maxBytes: UPLOAD_RULE.maxBytes,
                                  isUploading: uploadingCount > 0,
                                  upload: handleImageUpload,
                                  onReject: (reason) => toast.error(t(REJECT_MESSAGE[reason]), { id: reason }),
                              }
                            : null,
                        labels: {
                            toolbar: t('richEditor.toolbarLabel'),
                            loading: t('richEditor.loading'),
                            uploading: t('richEditor.uploading'),
                            uploadDisabled: t('richEditor.uploadDisabled'),
                            image: t('richEditor.toolbar.image'),
                            imageText: t('richEditor.toolbar.image'),
                            status: { status: t('richEditor.status'), characters: t('richEditor.characters'), images: t('richEditor.toolbar.image') },
                            actions: {
                                undo: t('richEditor.toolbar.undo'),
                                redo: t('richEditor.toolbar.redo'),
                                bold: t('richEditor.toolbar.bold'),
                                italic: t('richEditor.toolbar.italic'),
                                underline: NO_LABEL,
                                strike: t('richEditor.toolbar.strike'),
                                headingLarge: t('richEditor.toolbar.heading2'),
                                headingSmall: t('richEditor.toolbar.heading3'),
                                bulletList: t('richEditor.toolbar.bulletList'),
                                orderedList: t('richEditor.toolbar.orderedList'),
                                blockquote: t('richEditor.toolbar.blockquote'),
                                codeBlock: t('richEditor.toolbar.codeBlock'),
                                unlink: t('richEditor.link.remove'),
                            },
                            link: {
                                trigger: t('richEditor.toolbar.link'),
                                title: t('richEditor.link.title'),
                                description: t('richEditor.link.description'),
                                field: t('richEditor.link.label'),
                                placeholder: t('richEditor.link.placeholder'),
                                invalid: t('richEditor.link.invalid'),
                                cancel: t('richEditor.cancel'),
                                apply: t('richEditor.confirm'),
                            },
                            youtube: {
                                trigger: t('richEditor.toolbar.youtube'),
                                title: t('richEditor.youtube.title'),
                                description: t('richEditor.youtube.description'),
                                field: t('richEditor.youtube.label'),
                                placeholder: t('richEditor.youtube.placeholder'),
                                invalid: t('richEditor.youtube.invalid'),
                                cancel: t('richEditor.cancel'),
                                apply: t('richEditor.confirm'),
                            },
                            imageAlt: {
                                trigger: t('richEditor.imageAlt.title'),
                                field: t('richEditor.imageAlt.title'),
                                hint: t('richEditor.imageAlt.description'),
                                cancel: t('richEditor.cancel'),
                                apply: t('richEditor.imageAlt.save'),
                            },
                        },
                    }}
                    cancelHref={post ? `${boardPath}/${post.id}` : boardPath}
                    linkComponent={Link}
                    shouldFocusInvalidBody
                    onSubmit={handleSubmit}
                />
            </div>
        </PageFrame>
    )
}
