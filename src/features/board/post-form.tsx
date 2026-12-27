'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { TriangleAlert } from 'lucide-react'
import { useEffect, useId, useRef, useState, type FC, type ReactNode, type SubmitEvent } from 'react'
import { Controller, useForm, useFormState, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { FieldDescription, FieldError } from '@sharpening/core/components/field'
import { Input } from '@sharpening/core/components/input'
import { Marker } from '@sharpening/core/components/marker'
import { cn } from '@sharpening/core/lib/cn'
import { formatLabel } from '@sharpening/core/lib/labels'
import { PostOptionField, type PostOptionFieldProps } from '@features/board/post-option-field'
import { RichTextEditor, type RichTextEditorProps } from '@features/rich-text/rich-text-editor'
import { isRichTextEmpty, type RichTextDocument } from '@shared/lib/rich-text/rich-text-document'
import { ActionAlert } from '@shared/ui/action-alert'
import { BarButton } from '@shared/ui/bar-button'
import { BottomBar } from '@shared/ui/bottom-bar'
import { CharacterCount } from '@shared/ui/character-count'
import { FormField } from '@shared/ui/form-field'
import { joinIds } from '@shared/ui/join-ids'
import type { LinkComponentType } from '@shared/ui/link-component.type'
import { UnsavedChangesGuard, type UnsavedChangesGuardProps } from '@shared/ui/unsaved-changes-guard'

export type PostFormValues = { title: string; body: RichTextDocument; option: string | null; secondOption?: string | null }

type PostFormLabels = {
    title: string
    titlePlaceholder?: string
    titleRequired: string
    titleTooLong: string
    titleCount: string
    body: string
    submit: string
    submitting: string
    cancel: string
    unsaved?: string
    leave: UnsavedChangesGuardProps['labels']
}

export type PostFormProps = {
    defaultValues: PostFormValues
    labels: PostFormLabels
    titleMaxLength: number
    optionField?: Pick<PostOptionFieldProps, 'label' | 'items'>
    /** Another choice next to the first, for boards that ask for two. */
    secondOptionField?: Pick<PostOptionFieldProps, 'label' | 'items'>
    optionBadge?: ReactNode
    bodyHint?: ReactNode
    validateBody: (body: RichTextDocument) => string | null
    editor: Pick<RichTextEditorProps, 'labels' | 'policy' | 'imageUpload'>
    submitError?: string
    /** Moves the focus to the body when only the body fails the check, as the title already does. */
    shouldFocusInvalidBody?: boolean
    cancelHref: string
    linkComponent?: LinkComponentType
    onSubmit: (values: PostFormValues) => Promise<boolean>
}

const STATUS_CLASS_NAME = 'min-w-0 *:last:truncate *:last:leading-normal'

const createPostFormSchema = ({ labels, titleMaxLength, validateBody }: Pick<PostFormProps, 'labels' | 'titleMaxLength' | 'validateBody'>) =>
    z.object({
        title: z
            .string()
            .trim()
            .min(1, labels.titleRequired)
            .max(titleMaxLength, formatLabel(labels.titleTooLong, { max: titleMaxLength })),
        body: z.custom<RichTextDocument>().superRefine((body, context) => {
            const message = validateBody(body)
            if (message !== null) context.addIssue(message)
        }),
        option: z.string().nullable(),
        secondOption: z.string().nullable().optional(),
    })

/**
 * Body of a write or edit screen. A new post, whose default body is empty, can be sent once the body has content, and an edit once something changed.
 * It stays locked after `onSubmit` resolves to true, until the caller moves to the next screen. `{max}` in `labels.titleTooLong` becomes the limit.
 */
export const PostForm: FC<PostFormProps> = ({
    defaultValues,
    labels,
    titleMaxLength,
    optionField,
    secondOptionField,
    optionBadge,
    bodyHint,
    validateBody,
    editor,
    submitError,
    shouldFocusInvalidBody = false,
    cancelHref,
    linkComponent,
    onSubmit,
}) => {
    const alertRef = useRef<HTMLDivElement>(null)
    const [isSaved, setIsSaved] = useState(false)
    const formId = useId()
    const { control, handleSubmit } = useForm<PostFormValues>({
        resolver: zodResolver(createPostFormSchema({ labels, titleMaxLength, validateBody })),
        defaultValues,
    })
    const { errors, isDirty, isSubmitting } = useFormState({ control })
    const [title, body] = useWatch({ control, name: ['title', 'body'] })

    const titleId = `${formId}-title`
    const bodyHintId = `${formId}-body-hint`
    const bodyErrorId = `${formId}-body-error`
    const titleError = errors.title?.message
    const bodyError = typeof errors.body?.message === 'string' ? errors.body.message : undefined
    const bodyDescribedBy = joinIds(Boolean(bodyHint) && bodyHintId, Boolean(bodyError) && bodyErrorId)
    const isLocked = isSubmitting || isSaved
    const isUploading = editor.imageUpload?.isUploading ?? false
    const hasUnsavedChanges = isDirty && !isSaved
    const canSubmit = isRichTextEmpty(defaultValues.body) ? !isRichTextEmpty(body) : isDirty

    const handleValidSubmit = async (values: PostFormValues) => {
        if (!isUploading) setIsSaved(await onSubmit(values))
    }

    const handleFormSubmit = (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault()
        if (!isLocked) void handleSubmit(handleValidSubmit)(event)
    }

    useEffect(() => {
        if (submitError && !isSubmitting) alertRef.current?.scrollIntoView({ block: 'nearest' })
    }, [submitError, isSubmitting])

    return (
        <form noValidate data-slot='post-form' className='flex min-h-0 min-w-0 flex-1 flex-col bg-card' onSubmit={handleFormSubmit}>
            {submitError ? (
                <div ref={alertRef} className='flex shrink-0 flex-col gap-3 border-b border-border p-3.5'>
                    <ActionAlert variant='destructive' icon={<TriangleAlert />} description={submitError} />
                </div>
            ) : null}
            <div
                className={cn(
                    'grid shrink-0 gap-4 border-b border-border p-3.5',
                    (optionField || optionBadge) && 'md:grid-cols-[minmax(0,1fr)_var(--sp-dim-sidebar-width)]',
                    secondOptionField && 'md:grid-cols-[minmax(0,1fr)_10rem_var(--sp-dim-sidebar-width)]',
                )}>
                <Controller
                    control={control}
                    name='title'
                    render={({ field }) => (
                        <FormField
                            label={labels.title}
                            htmlFor={titleId}
                            labelAside={<CharacterCount length={title.length} maxLength={titleMaxLength} label={labels.titleCount} />}
                            error={titleError}
                            className='gap-2 *:first:h-4'>
                            <Input
                                {...field}
                                id={titleId}
                                autoComplete='off'
                                maxLength={titleMaxLength}
                                placeholder={labels.titlePlaceholder}
                                readOnly={isLocked}
                                aria-invalid={titleError !== undefined}
                                aria-describedby={titleError ? `${titleId}-error` : undefined}
                                className='h-9 text-sm'
                            />
                        </FormField>
                    )}
                />
                {secondOptionField ? (
                    <Controller
                        control={control}
                        name='secondOption'
                        render={({ field }) => (
                            <PostOptionField {...secondOptionField} value={field.value ?? null} isDisabled={isLocked} onChange={field.onChange} />
                        )}
                    />
                ) : null}
                {optionField ? (
                    <Controller
                        control={control}
                        name='option'
                        render={({ field }) => (
                            <PostOptionField {...optionField} value={field.value} isDisabled={isLocked} onChange={field.onChange} />
                        )}
                    />
                ) : null}
                {optionBadge && !optionField ? <div className='flex items-center md:h-9 md:self-end'>{optionBadge}</div> : null}
            </div>
            <Controller
                control={control}
                name='body'
                render={({ field }) => (
                    <RichTextEditor
                        {...editor}
                        ref={shouldFocusInvalidBody ? field.ref : undefined}
                        content={defaultValues.body}
                        label={labels.body}
                        isDisabled={isLocked}
                        isInvalid={bodyError !== undefined}
                        describedBy={bodyDescribedBy}
                        note={
                            bodyHint || bodyError ? (
                                <div className='flex shrink-0 flex-col gap-1 border-t border-border px-3.5 py-2'>
                                    {bodyHint ? <FieldDescription id={bodyHintId}>{bodyHint}</FieldDescription> : null}
                                    <FieldError id={bodyErrorId} className='leading-4'>
                                        {bodyError}
                                    </FieldError>
                                </div>
                            ) : null
                        }
                        onChange={field.onChange}
                    />
                )}
            />
            <BottomBar
                status={
                    <div role='status' className='flex min-w-0'>
                        {isLocked ? <Marker tone='neutral' label={labels.submitting} className={STATUS_CLASS_NAME} /> : null}
                        {!isLocked && hasUnsavedChanges && labels.unsaved ? (
                            <Marker tone='warning' label={labels.unsaved} className={STATUS_CLASS_NAME} />
                        ) : null}
                    </div>
                }
                actions={
                    <>
                        <BarButton label={labels.cancel} href={cancelHref} linkComponent={linkComponent} />
                        <BarButton
                            type='submit'
                            tone='signal'
                            label={labels.submit}
                            isBusy={isLocked}
                            disabled={!isLocked && (!canSubmit || isUploading)}
                        />
                    </>
                }
            />
            <UnsavedChangesGuard isDirty={hasUnsavedChanges} labels={labels.leave} />
        </form>
    )
}
