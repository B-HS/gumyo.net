'use client'

import type { FC } from 'react'
import { useSaveScheduleKinds } from '@entities/trip/trip/trip.query'
import type { ScheduleKindsSaveValues } from '@entities/trip/trip/trip.validate'
import { ScheduleKindsForm } from '@features/trip/schedule-kinds-form/schedule-kinds-form'
import { toKindsDefaults, withSavedIds } from '@widgets/trip/trip-editor/trip-editor.mapper'
import type { TripEditorTabProps } from '@widgets/trip/trip-editor/trip-editor.type'

const FIRST_USAGE = 1

export const KindsTab: FC<TripEditorTabProps> = ({ tripId, detail }) => {
    const saveScheduleKinds = useSaveScheduleKinds(tripId)

    const usageByKindId = detail.days
        .flatMap((day) => day.scheduleItems)
        .reduce<Record<string, number>>((usage, { kindId }) => ({ ...usage, [kindId]: (usage[kindId] ?? 0) + FIRST_USAGE }), {})

    const handleSubmit = async (values: ScheduleKindsSaveValues) => {
        const { ids } = await saveScheduleKinds.mutateAsync(values)
        return withSavedIds(values.kinds, ids)
    }

    return <ScheduleKindsForm defaultValues={toKindsDefaults(detail)} usageByKindId={usageByKindId} onSubmit={handleSubmit} />
}
