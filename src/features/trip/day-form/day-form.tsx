'use client'
'use no memo'

import { zodResolver } from '@hookform/resolvers/zod'
import type { FC } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import type { SavedDay, TripScheduleKind } from '@entities/trip/trip/trip.type'
import { dayInputSchema, type DayInput, type DayValues } from '@entities/trip/trip/trip.validate'
import { DayFactFields } from '@features/trip/day-form/day-fact-fields'
import { DayNoteFields } from '@features/trip/day-form/day-note-fields'
import { DayOverviewFields } from '@features/trip/day-form/day-overview-fields'
import { DayRouteFields } from '@features/trip/day-form/day-route-fields'
import { toSavedDayValues } from '@features/trip/day-form/day-saved-values'
import { DayScheduleFields } from '@features/trip/day-form/day-schedule-fields'
import { FORM_ISSUE_OPTIONS } from '@features/trip/form/form-issue'
import { TripForm } from '@features/trip/form/trip-form'

export type DayFormProps = {
    heading: string
    scheduleKinds: readonly TripScheduleKind[]
    defaultValues: DayInput
    /** Resolves with the ids of the saved rows, and rejects when the day was not saved. */
    onSubmit: (values: DayValues) => Promise<SavedDay>
}

/**
 * Form for one day. Give it a `key` that changes with the day, because `defaultValues` is read only on mount.
 */
export const DayForm: FC<DayFormProps> = ({ heading, scheduleKinds, defaultValues, onSubmit }) => {
    const form = useForm<DayInput, unknown, DayValues>({ resolver: zodResolver(dayInputSchema, FORM_ISSUE_OPTIONS), defaultValues })

    return (
        <FormProvider {...form}>
            <TripForm form={form} label={heading} onSubmit={async (values) => toSavedDayValues(values, await onSubmit(values))}>
                <DayOverviewFields heading={heading} />
                <DayFactFields />
                <DayRouteFields />
                <DayScheduleFields kinds={scheduleKinds} />
                <DayNoteFields />
            </TripForm>
        </FormProvider>
    )
}
