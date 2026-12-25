'use client'

import type { FC } from 'react'
import { useSaveTripBasics } from '@entities/trip/trip/trip.query'
import type { TripBasicsFormValues } from '@entities/trip/trip/trip.validate'
import { TripBasicsForm } from '@features/trip/trip-basics-form/trip-basics-form'
import { toBasicsDefaults, withSavedIds } from '@widgets/trip/trip-editor/trip-editor.mapper'
import type { TripEditorTabProps } from '@widgets/trip/trip-editor/trip-editor.type'

export const BasicsTab: FC<TripEditorTabProps> = ({ tripId, detail }) => {
    const saveBasics = useSaveTripBasics(tripId)

    const handleSubmit = async (values: TripBasicsFormValues) => {
        const { ids } = await saveBasics.mutateAsync(values)
        return { ...values, destinations: withSavedIds(values.destinations, ids) }
    }

    return <TripBasicsForm defaultValues={toBasicsDefaults(detail)} onSubmit={handleSubmit} />
}
