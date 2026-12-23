'use client'

import { useTranslations } from 'next-intl'
import { useState, type FC, type FormEvent } from 'react'
import { COMMENT_BODY_MAX_LENGTH } from '@/shared/constant/community'
import { CellButton } from '@/shared/ui/cell-button'
import { Textarea } from '@sharpening/core/components/textarea'

export type CommentFormProps = {
    placeholder: string
    isPending: boolean
    onSubmit: (body: string) => void
    onCancel?: () => void
}

export const CommentForm: FC<CommentFormProps> = ({ placeholder, isPending, onSubmit, onCancel }) => {
    const t = useTranslations('community.comments')
    const [body, setBody] = useState('')

    const trimmedBody = body.trim()
    const isSubmittable = trimmedBody.length > 0 && !isPending
    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        if (!isSubmittable) return
        onSubmit(trimmedBody)
    }

    return (
        <form className='flex flex-col gap-px bg-seam' onSubmit={handleSubmit} noValidate>
            <Textarea
                className='min-h-20 rounded-none border-0 bg-card px-3 py-2.5 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset'
                value={body}
                placeholder={placeholder}
                aria-label={placeholder}
                maxLength={COMMENT_BODY_MAX_LENGTH}
                onChange={(event) => setBody(event.target.value)}
            />
            <div className='flex flex-wrap items-stretch gap-px bg-seam'>
                {onCancel !== undefined && (
                    <CellButton type='button' onClick={onCancel}>
                        {t('cancel')}
                    </CellButton>
                )}
                <CellButton type='submit' tone='primary' disabled={!isSubmittable}>
                    {isPending ? t('submitting') : t('submit')}
                </CellButton>
                <div aria-hidden className='min-w-0 flex-1 bg-background' />
            </div>
        </form>
    )
}
