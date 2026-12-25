'use client'
'use no memo'

import { Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { useFormContext, useFormState } from 'react-hook-form'
import { Button } from '@sharpening/core/components/button'
import { Input } from '@sharpening/core/components/input'
import { MediaImage } from '@sharpening/core/components/media-image'
import { EMPTY_TO_NULL } from '@features/trip/form/form-value'
import type { BookingsFormInput, BookingsFormValues } from '@features/trip/form/trip-form.schema'
import { TripFieldError } from '@features/trip/form-field/trip-field-error'

export type BookingAttachmentRowProps = {
    name: `items.${number}.attachments.${number}`
    /** Address of an uploaded image. A link, whose address is typed, has none. */
    imageUrl?: string
    onRemove: () => void
}

export const BookingAttachmentRow: FC<BookingAttachmentRowProps> = ({ name, imageUrl, onRemove }) => {
    const t = useTranslations('tripEditor.attachments')
    const tCommon = useTranslations('common')
    const { control, register, getFieldState } = useFormContext<BookingsFormInput, unknown, BookingsFormValues>()
    const labelName = `${name}.label` as const
    const urlName = `${name}.url` as const
    const formState = useFormState({ control, name: [labelName, urlName] })

    const labelError = getFieldState(labelName, formState).error?.message
    const urlError = getFieldState(urlName, formState).error?.message
    const labelErrorId = `${labelName}-error`
    const urlErrorId = `${urlName}-error`

    return (
        <div data-slot='booking-attachment-row' className='flex min-w-0 items-start gap-2'>
            {imageUrl === undefined ? null : (
                <a
                    href={imageUrl}
                    target='_blank'
                    rel='noopener noreferrer'
                    title={imageUrl}
                    aria-label={`${t('imageUrl')} ${tCommon('newTab')}`}
                    className='size-8 shrink-0 overflow-hidden border border-border bg-background outline-none hover:opacity-85 focus-visible:border-ring'>
                    <MediaImage
                        src={imageUrl}
                        alt=''
                        fallbackLabel={tCommon('imageFailed')}
                        containerClassName='size-full min-h-0 gap-0 p-0 [&_span]:sr-only'
                        className='size-full object-cover'
                    />
                </a>
            )}
            <div className='flex min-w-0 flex-1 flex-col gap-2 sm:flex-row'>
                <div className='flex min-w-0 flex-1 flex-col gap-1.5'>
                    <Input
                        aria-label={t('label')}
                        aria-invalid={Boolean(labelError)}
                        aria-describedby={labelError && labelErrorId}
                        placeholder={t('labelPlaceholder')}
                        {...register(labelName, EMPTY_TO_NULL)}
                    />
                    <TripFieldError id={labelErrorId} message={labelError} />
                </div>
                {imageUrl === undefined ? (
                    <div className='flex min-w-0 flex-col gap-1.5 sm:flex-2'>
                        <Input
                            type='url'
                            aria-label={t('url')}
                            aria-invalid={Boolean(urlError)}
                            aria-describedby={urlError && urlErrorId}
                            placeholder='https://'
                            {...register(urlName)}
                        />
                        <TripFieldError id={urlErrorId} message={urlError} />
                    </div>
                ) : null}
            </div>
            <Button
                className='shrink-0 text-muted-foreground hover:text-destructive'
                type='button'
                variant='ghost'
                size='icon'
                aria-label={t('remove')}
                onClick={onRemove}>
                <Trash2 aria-hidden='true' />
            </Button>
        </div>
    )
}
