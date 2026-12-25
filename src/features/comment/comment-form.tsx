'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { type FC, type ReactNode, type SubmitEvent, useRef } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '@sharpening/core/components/button'
import { FieldError, FieldLabel } from '@sharpening/core/components/field'
import { Textarea } from '@sharpening/core/components/textarea'
import { cn } from '@sharpening/core/lib/cn'
import { formatLabel } from '@sharpening/core/lib/labels'
import { COMMENT_COMPOSER_CLASS, COMMENT_REPLY_INDENT_CLASS } from '@features/comment/comment-layout.constant'
import { BusyButton } from '@shared/ui/busy-button'
import { CharacterCount } from '@shared/ui/character-count'

export type CommentFormLabels = {
    field: string
    placeholder: string
    submit: string
    submitting: string
    cancel?: string
    required: string
    /** `{max}` is replaced with the limit. */
    tooLong: string
    count: string
}

export type CommentFormProps = {
    id: string
    maxLength: number
    defaultValue?: string
    submitError?: string
    options?: (isSubmitting: boolean) => ReactNode
    isReply?: boolean
    isAutoFocused?: boolean
    className?: string
    onSubmit: (body: string) => Promise<boolean>
} & ({ labels: CommentFormLabels & { cancel: string }; onCancel: () => void } | { labels: CommentFormLabels; onCancel?: undefined })

const EMPTY_VALUES = { body: '' }

const createCommentSchema = (maxLength: number, requiredMessage: string, tooLongMessage: string) =>
    z.object({ body: z.string().trim().min(1, requiredMessage).max(maxLength, tooLongMessage) })

/**
 * Comment form. `onSubmit` gets the trimmed text and resolves to whether it was saved. A saved form is cleared unless it has `onCancel`: the caller closes that one.
 * Clearing turns the submit button off, so the keyboard focus on it moves to the field.
 * Use `isReply` below a comment, `isAutoFocused` for a form that a button opens, and `className='min-h-0 p-0'` inside a comment.
 * The caller also moves focus back to that button when it closes the form, after a cancel and after a save.
 */
export const CommentForm: FC<CommentFormProps> = ({
    id,
    labels,
    maxLength,
    defaultValue = '',
    submitError,
    options,
    isReply = false,
    isAutoFocused = false,
    className,
    onSubmit,
    onCancel,
}) => {
    const submitRef = useRef<HTMLButtonElement>(null)

    const tooLongMessage = formatLabel(labels.tooLong, { max: maxLength })
    const { control, formState, handleSubmit, reset } = useForm({
        resolver: zodResolver(createCommentSchema(maxLength, labels.required, tooLongMessage)),
        defaultValues: { body: defaultValue },
        reValidateMode: 'onSubmit',
    })
    const { length } = useWatch({ control, name: 'body' }).trim()

    const { errors, isSubmitting } = formState
    const errorId = `${id}-error`
    const isEmpty = length === 0
    const isOverLimit = length > maxLength
    const requiredMessage = isEmpty ? errors.body?.message : undefined
    const fieldError = isOverLimit ? tooLongMessage : requiredMessage
    const error = fieldError ?? submitError

    const save = async ({ body }: typeof EMPTY_VALUES) => {
        const isSaved = await onSubmit(body)
        if (!isSaved || onCancel) return

        if (submitRef.current?.matches(':focus-visible')) document.getElementById(id)?.focus()
        reset(EMPTY_VALUES)
    }

    const handleFormSubmit = (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault()
        if (!isSubmitting) void handleSubmit(save)(event)
    }

    return (
        <form
            data-slot='comment-form'
            noValidate
            className={cn(
                'flex min-w-0 flex-col gap-2.5',
                COMMENT_COMPOSER_CLASS,
                isReply && ['border-b border-border', COMMENT_REPLY_INDENT_CLASS],
                className,
            )}
            onSubmit={handleFormSubmit}>
            <FieldLabel htmlFor={id} className='sr-only'>
                {labels.field}
            </FieldLabel>
            <Controller
                control={control}
                name='body'
                render={({ field }) => (
                    <Textarea
                        {...field}
                        id={id}
                        placeholder={labels.placeholder}
                        readOnly={isSubmitting}
                        autoFocus={isAutoFocused}
                        aria-invalid={fieldError !== undefined}
                        aria-describedby={error ? errorId : undefined}
                        className='h-24 resize-none bg-card text-xs leading-relaxed'
                    />
                )}
            />
            <FieldError id={errorId} className='leading-4'>
                {error}
            </FieldError>
            <div className='flex min-w-0 items-center gap-2'>
                {options?.(isSubmitting)}
                <CharacterCount length={length} maxLength={maxLength} label={labels.count} className='ms-auto me-1' />
                {onCancel ? (
                    <Button type='button' variant='ghost' size='sm' disabled={isSubmitting} onClick={onCancel}>
                        {labels.cancel}
                    </Button>
                ) : null}
                <BusyButton ref={submitRef} type='submit' isBusy={isSubmitting} busyLabel={labels.submitting} disabled={isEmpty || isOverLimit}>
                    {labels.submit}
                </BusyButton>
            </div>
        </form>
    )
}
