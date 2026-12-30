'use client'

import { createTripTextField } from '@features/trip/form-field/create-trip-text-field'
import type { BookingsFormInput } from '@features/trip/form/trip-form.schema'

export const BookingTextField = createTripTextField<BookingsFormInput>('booking')
