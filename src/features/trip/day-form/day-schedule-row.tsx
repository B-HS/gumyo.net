'use client'
'use no memo'

import { ExternalLink } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { useFormContext, useFormState, useWatch } from 'react-hook-form'
import { Button } from '@sharpening/core/components/button'
import { NativeSelect } from '@sharpening/core/components/native-select'
import type { TripScheduleKind } from '@entities/trip/trip/trip.type'
import type { DayInput, DayValues } from '@entities/trip/trip/trip.validate'
import { DayTextField } from '@features/trip/day-form/day-text-field'
import { EMPTY_TO_NULL } from '@features/trip/form/form-value'
import { TripFormField } from '@features/trip/form-field/trip-form-field'
import { ScheduleKindMarker } from '@features/trip/schedule-kind/schedule-kind-marker'
import { buildMapUrl } from '@shared/trip/constants/trip'

export type DayScheduleRowProps = {
    index: number
    kinds: readonly TripScheduleKind[]
}

export const DayScheduleRow: FC<DayScheduleRowProps> = ({ index, kinds }) => {
    const t = useTranslations('tripEditor.schedule')
    const { control, register, getFieldState } = useFormContext<DayInput, unknown, DayValues>()
    const kindName = `scheduleItems.${index}.kindId` as const
    const formState = useFormState({ control, name: kindName })
    const [kindId, mapQuery] = useWatch({ control, name: [kindName, `scheduleItems.${index}.mapQuery`] })

    const selectedKind = kinds.find((kind) => kind.id === kindId)

    return (
        <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-4'>
            <DayTextField name={`scheduleItems.${index}.timeLabel`} label={t('time')} placeholder='09:30' inputClassName='font-mono' />
            <DayTextField name={`scheduleItems.${index}.title`} label={t('content')} className='lg:col-span-2' />
            <TripFormField htmlFor={`day-scheduleItems-${index}-kindId`} label={t('kind')} error={getFieldState(kindName, formState).error?.message}>
                {(controlProps) => (
                    <div className='relative'>
                        <NativeSelect {...controlProps} className={selectedKind && '[&>select]:ps-6.5'} {...register(kindName)}>
                            {kinds.map((kind) => (
                                <option key={kind.id} value={kind.id}>
                                    {kind.label}
                                </option>
                            ))}
                        </NativeSelect>
                        {selectedKind ? (
                            <ScheduleKindMarker
                                colorToken={selectedKind.colorToken}
                                className='pointer-events-none absolute start-2.5 top-1/2 -translate-y-1/2'
                            />
                        ) : null}
                    </div>
                )}
            </TripFormField>
            <DayTextField name={`scheduleItems.${index}.note`} label={t('note')} options={EMPTY_TO_NULL} className='sm:col-span-2' />
            <DayTextField
                name={`scheduleItems.${index}.bufferNote`}
                label={t('buffer')}
                options={EMPTY_TO_NULL}
                placeholder={selectedKind?.bufferLabel ?? ''}
            />
            <DayTextField
                name={`scheduleItems.${index}.mapQuery`}
                label={t('mapQuery')}
                options={EMPTY_TO_NULL}
                placeholder={t('mapPlaceholder')}
                end={
                    mapQuery?.trim() ? (
                        <Button className='shrink-0' variant='ghost' size='icon' asChild>
                            <a
                                href={buildMapUrl(mapQuery)}
                                target='_blank'
                                rel='noopener noreferrer'
                                aria-label={t('mapPreview')}
                                title={t('mapPreview')}>
                                <ExternalLink aria-hidden='true' />
                            </a>
                        </Button>
                    ) : null
                }
            />
        </div>
    )
}
