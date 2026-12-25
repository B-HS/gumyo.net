'use client'

import type { FC } from 'react'
import { useSaveFlights, useSaveLodgings } from '@entities/trip/trip/trip.query'
import type { FlightValues, LodgingValues } from '@entities/trip/trip/trip.validate'
import { FlightsForm } from '@features/trip/flights-form/flights-form'
import { LodgingsForm } from '@features/trip/lodgings-form/lodgings-form'
import { toFlightDefaults, toLodgingDefaults, withSavedIds } from '@widgets/trip/trip-editor/trip-editor.mapper'
import type { TripEditorTabProps } from '@widgets/trip/trip-editor/trip-editor.type'

export const TravelTab: FC<TripEditorTabProps> = ({ tripId, detail }) => {
    const { mutateAsync: saveFlights } = useSaveFlights(tripId)
    const { mutateAsync: saveLodgings } = useSaveLodgings(tripId)

    const handleSaveFlights = async (flights: FlightValues[]) => {
        const { ids } = await saveFlights(flights)
        return withSavedIds(flights, ids)
    }
    const handleSaveLodgings = async (lodgings: LodgingValues[]) => {
        const { ids } = await saveLodgings(lodgings)
        return withSavedIds(lodgings, ids)
    }

    return (
        <>
            <FlightsForm defaultValues={toFlightDefaults(detail)} onSubmit={handleSaveFlights} />
            <LodgingsForm defaultValues={toLodgingDefaults(detail)} onSubmit={handleSaveLodgings} />
        </>
    )
}
