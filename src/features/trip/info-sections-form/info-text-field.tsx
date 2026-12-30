'use client'

import { createTripTextField } from '@features/trip/form-field/create-trip-text-field'
import type { InfoSectionsFormInput } from '@features/trip/form/trip-form.schema'

export const InfoTextField = createTripTextField<InfoSectionsFormInput>('info')
