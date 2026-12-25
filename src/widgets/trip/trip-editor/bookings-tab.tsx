'use client'

import type { FC } from 'react'
import { useSaveBookings } from '@entities/trip/trip/trip.query'
import type { BookingValues } from '@entities/trip/trip/trip.validate'
import { useUploadImage } from '@entities/trip/upload/upload.query'
import { BookingsForm } from '@features/trip/bookings-form/bookings-form'
import { toBookingDefaults, toSavedBookings } from '@widgets/trip/trip-editor/trip-editor.mapper'
import type { TripEditorTabProps } from '@widgets/trip/trip-editor/trip-editor.type'

const UPLOAD_KIND = 'booking'

export const BookingsTab: FC<TripEditorTabProps> = ({ tripId, detail, isUploadEnabled }) => {
    const { mutateAsync: saveBookings } = useSaveBookings(tripId)
    const { mutateAsync: uploadImage } = useUploadImage(UPLOAD_KIND)

    const handleSubmit = async (bookings: BookingValues[]) => toSavedBookings(bookings, await saveBookings(bookings))

    const handleUploadImage = async (file: File) => {
        try {
            return await uploadImage(file)
        } catch {
            return null
        }
    }

    return (
        <BookingsForm
            defaultValues={toBookingDefaults(detail)}
            isUploadEnabled={isUploadEnabled}
            onUploadImage={handleUploadImage}
            onSubmit={handleSubmit}
        />
    )
}
