'use client'

import { useTranslations } from 'next-intl'
import { type FC, useId, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Calendar } from '@sharpening/core/components/calendar'
import type { MemoDateValue } from '@entities/memo/database/value.schema'
import { ReminderField } from '@features/memo/reminder/reminder-field'
import { formatLocalDateTime } from '@shared/lib/date'
import { fromDateOnly, isDateOnly, toDateOnly } from '@shared/lib/date-only'
import { SegmentedControl } from '@shared/ui/segmented-control'
import { SwitchField } from '@shared/ui/switch-field'
import { TimeSelect } from '@shared/ui/time-select'

type DatePickerFormProps = { value: MemoDateValue | null; onChange: (value: MemoDateValue | null) => void }

type Side = 'from' | 'to'

const FIRST_TIME = '09:00'
const MINUTE_STEP = 5

const getLocalZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone

const getDay = (moment: string) => (isDateOnly(moment) ? moment : toDateOnly(new Date(moment)))

const getTime = (moment: string) => {
    if (isDateOnly(moment)) return FIRST_TIME
    return formatLocalDateTime(moment).slice(-FIRST_TIME.length)
}

const createMoment = (day: string, time: string | null) => (time === null ? day : new Date(`${day}T${time}:00`).toISOString())

/** A day or a moment, or everything between two of them. Every press is saved at once. */
export const DatePickerForm: FC<DatePickerFormProps> = ({ value, onChange }) => {
    const id = useId()
    const [side, setSide] = useState<Side>('from')

    const t = useTranslations('memo')

    const from = value?.from ?? null
    const to = value?.to ?? null
    const hasTime = from !== null && !isDateOnly(from)
    const chosen = side === 'to' ? to : from

    const save = (next: { from: string; to: string | null }) => {
        const isTurned = next.to !== null && next.to < next.from
        const [start, end] = isTurned ? [next.to ?? next.from, next.from] : [next.from, next.to]
        onChange({ from: start, to: end, timeZone: isDateOnly(start) ? null : getLocalZone(), reminder: value?.reminder })
    }

    const saveSide = (moment: string) => save(side === 'to' && from !== null ? { from, to: moment } : { from: moment, to })

    const handleDay = (date: Date) => saveSide(createMoment(toDateOnly(date), hasTime ? getTime(chosen ?? from ?? '') : null))

    const handleTimeToggle = (isOn: boolean) => {
        if (from === null) return
        const convert = (moment: string) => createMoment(getDay(moment), isOn ? FIRST_TIME : null)
        save({ from: convert(from), to: to === null ? null : convert(to) })
    }

    const handleEndToggle = (isOn: boolean) => {
        if (from === null) return
        save({ from, to: isOn ? from : null })
        setSide(isOn ? 'to' : 'from')
    }

    return (
        <div className='flex flex-col'>
            {to === null ? null : (
                <SegmentedControl
                    aria-label={t('database.dateSide')}
                    variant='flush'
                    isFullWidth
                    options={[
                        { value: 'from', label: t('database.dateStart') },
                        { value: 'to', label: t('database.dateEnd') },
                    ]}
                    value={side}
                    onChange={setSide}
                    className='h-9 shrink-0 border-s-0 border-b border-border'
                />
            )}
            <Calendar
                key={side}
                hasTodayMark
                selected={fromDateOnly(chosen === null ? null : getDay(chosen))}
                onSelect={handleDay}
                className='border-0'
            />
            <div className='flex flex-col gap-3 border-t border-border p-3'>
                <SwitchField
                    id={`${id}-end`}
                    label={t('database.dateHasEnd')}
                    checked={to !== null}
                    disabled={from === null}
                    onCheckedChange={handleEndToggle}
                />
                <SwitchField
                    id={`${id}-time`}
                    label={t('database.dateHasTime')}
                    checked={hasTime}
                    disabled={from === null}
                    onCheckedChange={handleTimeToggle}
                />
                {hasTime && chosen !== null ? (
                    <TimeSelect
                        value={getTime(chosen)}
                        labels={{ hour: t('database.hour'), minute: t('database.minute') }}
                        minuteStep={MINUTE_STEP}
                        onChange={(time) => saveSide(createMoment(getDay(chosen), time))}
                    />
                ) : null}
                <ReminderField
                    reminder={value?.reminder ?? null}
                    hasTime={hasTime}
                    isDisabled={value === null}
                    onChange={(reminder) => {
                        if (value !== null) onChange({ ...value, reminder })
                    }}
                />
            </div>
            <div className='flex h-9 items-stretch border-t border-border'>
                <Button type='button' variant='ghost' size='bar-sm' disabled={value === null} onClick={() => onChange(null)} className='flex-1'>
                    {t('database.valueClear')}
                </Button>
            </div>
        </div>
    )
}
