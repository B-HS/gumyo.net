'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { useFieldArray, useFormContext } from 'react-hook-form'
import type { TripScheduleKind } from '@entities/trip/trip/trip.type'
import type { DayInput, DayValues } from '@entities/trip/trip/trip.validate'
import { DayScheduleRow } from '@features/trip/day-form/day-schedule-row'
import type { ScheduleItemInput } from '@features/trip/form/trip-form.schema'
import { SortableRowsSection } from '@features/trip/sortable-rows/sortable-rows-section'

export type DayScheduleFieldsProps = { kinds: readonly TripScheduleKind[] }

const EMPTY_SCHEDULE_ITEM = { timeLabel: '', title: '', kindId: '', note: null, bufferNote: null, mapQuery: null } satisfies ScheduleItemInput

export const DayScheduleFields: FC<DayScheduleFieldsProps> = ({ kinds }) => {
    const t = useTranslations('tripEditor.day')
    const { control } = useFormContext<DayInput, unknown, DayValues>()
    const { fields, append, move, remove } = useFieldArray({ control, name: 'scheduleItems', keyName: 'fieldKey' })

    return (
        <SortableRowsSection
            title={t('timelineTitle')}
            addLabel={t('addSchedule')}
            removeLabel={t('removeSchedule')}
            rowKeys={fields.map(({ fieldKey }) => fieldKey)}
            onAdd={() => append({ ...EMPTY_SCHEDULE_ITEM, kindId: kinds[0]?.id ?? '' })}
            onRemove={remove}
            onMove={move}
            renderRow={(index) => <DayScheduleRow index={index} kinds={kinds} />}
        />
    )
}
