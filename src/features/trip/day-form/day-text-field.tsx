'use client'

import type { DayInput } from '@entities/trip/trip/trip.validate'
import { createTripTextField } from '@features/trip/form-field/create-trip-text-field'

export const DayTextField = createTripTextField<DayInput>('day')
