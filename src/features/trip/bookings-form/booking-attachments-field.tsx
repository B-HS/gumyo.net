'use client'
'use no memo'

import { ImagePlus, Link2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useEffect, useId, useRef, useState } from 'react'
import { useFieldArray, useFormContext, useFormState } from 'react-hook-form'
import { FieldDescription } from '@sharpening/core/components/field'
import type { BookingAttachmentInput } from '@entities/trip/trip/trip.validate'
import type { UploadedImage } from '@entities/upload/upload.api'
import { BookingAttachmentRow } from '@features/trip/bookings-form/booking-attachment-row'
import type { BookingsFormInput, BookingsFormValues } from '@features/trip/form/trip-form.schema'
import { TripFieldError } from '@features/trip/form-field/trip-field-error'
import { UPLOAD_IMAGE_ACCEPT } from '@shared/trip/constants/upload'
import { BarButton } from '@shared/ui/bar-button'
import { FilePickerInput } from '@shared/ui/file-picker-input'
import { SectionBar } from '@shared/ui/section-bar'

const EMPTY_LINK_ATTACHMENT = { kind: 'link', url: '', label: null, uploadId: null } satisfies BookingAttachmentInput

export type BookingAttachmentsFieldProps = {
    bookingIndex: number
    isUploadEnabled: boolean
    /** Resolves with `null` when the image was refused. */
    onUploadImage: (file: File) => Promise<UploadedImage | null>
}

/**
 * Links and images of one booking. Give it a `key` that stays with the booking.
 * An image is added to the booking where it was picked even if that booking moves during the upload, and is dropped if the booking is removed.
 */
export const BookingAttachmentsField: FC<BookingAttachmentsFieldProps> = ({ bookingIndex, isUploadEnabled, onUploadImage }) => {
    const fileInputRef = useRef<HTMLInputElement>(null)
    const appendImageRef = useRef<((image: UploadedImage) => void) | null>(null)

    const [isUploading, setIsUploading] = useState(false)

    const t = useTranslations('tripEditor.attachments')
    const tEditor = useTranslations('richEditor')
    const titleId = useId()
    const noticeId = useId()
    const name = `items.${bookingIndex}.attachments` as const
    const { control, getFieldState } = useFormContext<BookingsFormInput, unknown, BookingsFormValues>()
    const { fields, append, remove } = useFieldArray({ control, name, keyName: 'fieldKey' })
    const formState = useFormState({ control, name })
    const { error } = getFieldState(name, formState)

    const uploadFile = async (file: File) => {
        setIsUploading(true)
        const image = await onUploadImage(file)
        setIsUploading(false)
        if (image !== null) appendImageRef.current?.(image)
    }

    useEffect(() => {
        appendImageRef.current = ({ id, url }) => append({ kind: 'image', url, label: null, uploadId: id }, { shouldFocus: false })

        return () => {
            appendImageRef.current = null
        }
    }, [append])

    return (
        <div role='group' aria-labelledby={titleId} className='flex min-w-0 flex-col border border-border'>
            <FilePickerInput
                ref={fileInputRef}
                aria-label={t('fileInput')}
                accept={UPLOAD_IMAGE_ACCEPT}
                disabled={!isUploadEnabled || isUploading}
                onSelect={([file]) => void uploadFile(file)}
            />
            <SectionBar
                title={t('count', { count: fields.length })}
                titleId={titleId}
                headingTag='p'
                className='last:border-b-0'
                end={
                    <>
                        <BarButton isCollapsible label={t('addLink')} icon={<Link2 />} onClick={() => append(EMPTY_LINK_ATTACHMENT)} />
                        <BarButton
                            isCollapsible
                            label={t('uploadImage')}
                            icon={<ImagePlus />}
                            isBusy={isUploading}
                            busyLabel={tEditor('uploading')}
                            disabled={!isUploadEnabled}
                            aria-describedby={isUploadEnabled ? undefined : noticeId}
                            onClick={() => fileInputRef.current?.click()}
                        />
                    </>
                }
            />
            {fields.length > 0 || !isUploadEnabled || error ? (
                <div className='flex min-w-0 flex-col gap-2 p-2'>
                    {isUploadEnabled ? null : <FieldDescription id={noticeId}>{t('uploadDisabled')}</FieldDescription>}
                    {fields.map(({ fieldKey, kind, url }, index) => (
                        <BookingAttachmentRow
                            key={fieldKey}
                            name={`${name}.${index}`}
                            imageUrl={kind === 'image' ? url : undefined}
                            onRemove={() => remove(index)}
                        />
                    ))}
                    <TripFieldError message={error?.root?.message ?? error?.message} />
                </div>
            ) : null}
        </div>
    )
}
