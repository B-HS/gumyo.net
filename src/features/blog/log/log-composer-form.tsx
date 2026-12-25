'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { ImageIcon, Send, X } from 'lucide-react'
import { type FC, type SubmitEvent, useRef } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '@sharpening/core/components/button'
import { Field, FieldError, FieldLabel } from '@sharpening/core/components/field'
import { MediaImage } from '@sharpening/core/components/media-image'
import { Textarea } from '@sharpening/core/components/textarea'
import { cn } from '@sharpening/core/lib/cn'
import { BLOG_IMAGE_FILE_RULE, type UploadedBlogImage } from '@entities/blog-image/blog-image.schema'
import { MESSAGE_BODY_MAX_LENGTH } from '@entities/blog-message/blog-message.schema'
import { LOG_BODY_TOO_LONG_MESSAGE } from '@features/blog/log/log-feed.constant'
import { SITE_TRACK } from '@shared/constants/site-track'
import { BarButton } from '@shared/ui/bar-button'
import { CharacterCount } from '@shared/ui/character-count'
import { FilePickerInput } from '@shared/ui/file-picker-input'
import { UserAvatar } from '@shared/ui/user-avatar'

export type LogComposerFormProps = {
    authorName: string
    avatarUrl: string | null
    attachments: readonly UploadedBlogImage[]
    isUploading: boolean
    onSelectFiles: (files: File[]) => void
    onRemoveAttachment: (imageId: string) => void
    onPublish: (body: string) => Promise<boolean>
}

const composerSchema = z.object({ body: z.string().trim().min(1).max(MESSAGE_BODY_MAX_LENGTH, LOG_BODY_TOO_LONG_MESSAGE) })

const EMPTY_VALUES = { body: '' }
const BODY_ID = 'log-composer-body'
const ERROR_ID = `${BODY_ID}-error`

/**
 * Form of a new log. `onPublish` gets the trimmed text and resolves to whether it was published. Only a published form is cleared.
 */
export const LogComposerForm: FC<LogComposerFormProps> = ({
    authorName,
    avatarUrl,
    attachments,
    isUploading,
    onSelectFiles,
    onRemoveAttachment,
    onPublish,
}) => {
    const fileInputRef = useRef<HTMLInputElement>(null)
    const publishRef = useRef<HTMLButtonElement>(null)

    const { control, formState, handleSubmit, reset } = useForm({ resolver: zodResolver(composerSchema), defaultValues: EMPTY_VALUES })
    const { length } = useWatch({ control, name: 'body' }).trim()

    const { isSubmitting } = formState
    const isBusy = isUploading || isSubmitting
    const isOverLimit = length > MESSAGE_BODY_MAX_LENGTH

    const publish = async ({ body }: typeof EMPTY_VALUES) => {
        const isPublished = await onPublish(body)
        if (!isPublished) return

        if (publishRef.current?.matches(':focus-visible')) document.getElementById(BODY_ID)?.focus()
        reset(EMPTY_VALUES)
    }

    const handleFormSubmit = (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault()
        if (!isBusy) void handleSubmit(publish)(event)
    }

    return (
        <form data-slot='log-composer' noValidate className='flex shrink-0 flex-col border-b border-border bg-card' onSubmit={handleFormSubmit}>
            <div className='flex'>
                <div className='shrink-0 py-3.5 ps-3.5 xl:w-rail xl:border-e xl:border-border xl:pe-3.5'>
                    <div className='relative flex h-8 min-w-0 items-center xl:gap-3'>
                        <UserAvatar name={authorName} avatarUrl={avatarUrl} />
                        <div className='flex min-w-0 flex-col max-xl:sr-only'>
                            <span className='truncate text-xs leading-tight font-semibold text-foreground'>{authorName}</span>
                            <span className='truncate text-2xs leading-tight text-muted-foreground'>새 로그</span>
                        </div>
                    </div>
                </div>
                <div className='flex min-w-0 flex-1 flex-col gap-3 py-3.5 ps-3 pe-3.5 xl:ps-3.5'>
                    <Field>
                        <FieldLabel htmlFor={BODY_ID} className='sr-only'>
                            메시지 작성
                        </FieldLabel>
                        <Controller
                            control={control}
                            name='body'
                            render={({ field }) => (
                                <Textarea
                                    {...field}
                                    id={BODY_ID}
                                    placeholder='메시지 작성'
                                    readOnly={isSubmitting}
                                    aria-invalid={isOverLimit}
                                    aria-describedby={isOverLimit ? ERROR_ID : undefined}
                                    className='block field-sizing-content max-h-80 min-h-20 resize-none text-sm'
                                />
                            )}
                        />
                        <FieldError id={ERROR_ID} className='leading-4'>
                            {isOverLimit ? LOG_BODY_TOO_LONG_MESSAGE : null}
                        </FieldError>
                    </Field>
                    {attachments.length > 0 ? (
                        <ul aria-label='첨부한 이미지' className='flex flex-wrap gap-2'>
                            {attachments.map(({ id, url }, index) => (
                                <li key={id} className='relative size-20'>
                                    <MediaImage
                                        src={url}
                                        alt={`첨부 이미지 ${index + 1}`}
                                        containerClassName='size-full min-h-0 border border-border bg-background'
                                        className='size-full object-cover'
                                    />
                                    <Button
                                        type='button'
                                        variant='outline'
                                        size='icon-xs'
                                        aria-label={`첨부 이미지 ${index + 1} 제거`}
                                        disabled={isBusy}
                                        onClick={() => onRemoveAttachment(id)}
                                        className='absolute end-1 top-1 bg-popover'>
                                        <X aria-hidden='true' />
                                    </Button>
                                </li>
                            ))}
                        </ul>
                    ) : null}
                </div>
            </div>
            <div className='flex h-9 items-stretch border-t border-border'>
                <FilePickerInput
                    ref={fileInputRef}
                    data-slot='log-attach-input'
                    aria-label='첨부할 이미지 파일'
                    accept={BLOG_IMAGE_FILE_RULE.mimeTypes.join(',')}
                    multiple
                    disabled={isBusy}
                    onSelect={onSelectFiles}
                />
                <BarButton
                    data-slot='log-attach'
                    label='이미지 첨부'
                    icon={<ImageIcon />}
                    line='end'
                    isBusy={isUploading}
                    busyLabel='이미지 올리는 중'
                    disabled={isSubmitting}
                    className={cn('*:justify-start! *:px-3.5!', SITE_TRACK.RAIL)}
                    onClick={() => fileInputRef.current?.click()}
                />
                <span data-slot='log-composer-count' className='flex min-w-0 flex-1 items-center justify-end px-3.5'>
                    <CharacterCount length={length} maxLength={MESSAGE_BODY_MAX_LENGTH} label='글자 수' />
                </span>
                <BarButton
                    ref={publishRef}
                    data-slot='log-publish'
                    type='submit'
                    tone='signal'
                    label='게시'
                    icon={<Send />}
                    isCollapsible
                    isBusy={isSubmitting}
                    busyLabel='게시하는 중'
                    disabled={length === 0 || isOverLimit || isUploading}
                />
            </div>
        </form>
    )
}
