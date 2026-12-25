'use client'

import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { useDeleteDay, useReorderDays, useSaveDay } from '@entities/trip/trip/trip.query'
import type { DayValues } from '@entities/trip/trip/trip.validate'
import { DayForm } from '@features/trip/day-form/day-form'
import { DayList } from '@features/trip/day-list/day-list'
import { useFormScope } from '@features/trip/form/use-save-scope'
import { toDayDefaults, toDayDraft, toDayHeading } from '@widgets/trip/trip-editor/trip-editor.mapper'
import type { TripEditorTabProps } from '@widgets/trip/trip-editor/trip-editor.type'

type DaySelection = { dayId: string | null; formKey: string }

const NEIGHBOR_OFFSET = 1

const createDraftSelection = () => ({ dayId: null, formKey: crypto.randomUUID() }) satisfies DaySelection

const createSelection = (dayId: string | undefined): DaySelection => (dayId === undefined ? createDraftSelection() : { dayId, formKey: dayId })

const findNeighborId = (dayIds: readonly string[], dayId: string) => {
    const index = dayIds.indexOf(dayId)
    return dayIds[index + NEIGHBOR_OFFSET] ?? dayIds[index - NEIGHBOR_OFFSET]
}

/**
 * Days of the trip and the form of the picked one. A new day keeps its `formKey` when it is saved, so the form and its focus stay.
 */
export const DaysTab: FC<TripEditorTabProps> = ({ tripId, detail }) => {
    const t = useTranslations('tripEditor')
    const { requestLeave } = useFormScope()
    const saveDay = useSaveDay(tripId)
    const deleteDay = useDeleteDay(tripId)
    const reorderDays = useReorderDays(tripId)
    const [selection, setSelection] = useState(() => createSelection(detail.days[0]?.id))

    const selectedIndex = detail.days.findIndex(({ id }) => id === selection.dayId)
    const selectedDay = detail.days[selectedIndex]

    const handleSelect = (dayId: string) => {
        if (dayId !== selection.dayId) requestLeave(() => setSelection(createSelection(dayId)))
    }

    const handleDelete = async (dayId: string) => {
        const neighborId = findNeighborId(
            detail.days.map(({ id }) => id),
            dayId,
        )
        await deleteDay.mutateAsync(dayId)
        setSelection((current) => (current.dayId === dayId ? createSelection(neighborId) : current))
    }

    const handleSubmit = async (values: DayValues) => {
        const saved = await saveDay.mutateAsync(values)
        setSelection((current) => (current.formKey === selection.formKey ? { ...current, dayId: saved.id } : current))
        return saved
    }

    return (
        <div className='grid min-w-0 bg-card lg:grid-cols-[18rem_minmax(0,1fr)]'>
            <DayList
                days={detail.days}
                selectedDayId={selection.dayId}
                onSelect={handleSelect}
                onCreate={() => requestLeave(() => setSelection(createDraftSelection()))}
                onDelete={handleDelete}
                onReorder={(dayIds) => reorderDays.mutate(dayIds)}
            />
            <DayForm
                key={selection.formKey}
                heading={selectedDay ? toDayHeading(selectedDay, selectedIndex) : t('newDay')}
                scheduleKinds={detail.scheduleKinds}
                defaultValues={selectedDay ? toDayDefaults(selectedDay) : toDayDraft(detail)}
                onSubmit={handleSubmit}
            />
        </div>
    )
}
