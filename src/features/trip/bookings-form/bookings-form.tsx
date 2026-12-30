'use client'
'use no memo'

import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { useFieldArray, useForm } from 'react-hook-form'
import type { BookingInput, BookingValues } from '@entities/trip/trip/trip.validate'
import type { UploadedImage } from '@entities/upload/upload.api'
import { BookingAttachmentsField } from '@features/trip/bookings-form/booking-attachments-field'
import { BookingFields } from '@features/trip/bookings-form/booking-fields'
import { FORM_ISSUE_OPTIONS } from '@features/trip/form/form-issue'
import { TripForm } from '@features/trip/form/trip-form'
import { bookingsFormSchema, type BookingsFormInput, type BookingsFormValues } from '@features/trip/form/trip-form.schema'
import { TripFieldError } from '@features/trip/form-field/trip-field-error'
import { SortableRowsSection } from '@features/trip/sortable-rows/sortable-rows-section'

const EMPTY_BOOKING = {
    title: '',
    whenLabel: null,
    priority: 'p2',
    linkLabel: null,
    linkUrl: null,
    actionNote: null,
    planStatus: null,
    attachments: [],
} satisfies BookingInput

export type BookingsFormProps = {
    /** Read only on mount. */
    defaultValues: BookingInput[]
    isUploadEnabled: boolean
    /** Resolves with `null` when the image was refused. */
    onUploadImage: (file: File) => Promise<UploadedImage | null>
    /** Resolves with the saved bookings, including the ids of new rows, and rejects when nothing was saved. */
    onSubmit: (values: BookingValues[]) => Promise<BookingInput[]>
}

export const BookingsForm: FC<BookingsFormProps> = ({ defaultValues, isUploadEnabled, onUploadImage, onSubmit }) => {
    const [uploadCount, setUploadCount] = useState(0)

    const t = useTranslations('tripEditor.bookings')
    const form = useForm<BookingsFormInput, unknown, BookingsFormValues>({
        resolver: zodResolver(bookingsFormSchema, FORM_ISSUE_OPTIONS),
        defaultValues: { items: defaultValues },
    })
    const { fields, append, move, remove } = useFieldArray({ control: form.control, name: 'items', keyName: 'fieldKey' })
    const listError = form.formState.errors.items

    const handleUploadImage = async (file: File) => {
        setUploadCount((count) => count + 1)
        try {
            return await onUploadImage(file)
        } finally {
            setUploadCount((count) => count - 1)
        }
    }

    return (
        <TripForm form={form} label={t('title')} isBlocked={uploadCount > 0} onSubmit={async ({ items }) => ({ items: await onSubmit(items) })}>
            <SortableRowsSection
                title={t('title')}
                description={t('description')}
                addLabel={t('add')}
                removeLabel={t('remove')}
                emptyText={t('empty')}
                rowKeys={fields.map(({ fieldKey }) => fieldKey)}
                onAdd={() => append(EMPTY_BOOKING)}
                onMove={move}
                onRemove={remove}
                renderRow={(index) => (
                    <div className='flex min-w-0 flex-col gap-3'>
                        <BookingFields index={index} />
                        <BookingAttachmentsField bookingIndex={index} isUploadEnabled={isUploadEnabled} onUploadImage={handleUploadImage} />
                    </div>
                )}>
                <TripFieldError message={listError?.root?.message ?? listError?.message} />
            </SortableRowsSection>
        </TripForm>
    )
}
