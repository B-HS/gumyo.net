'use client'

import { useTranslations } from 'next-intl'
import { type FC, useId } from 'react'
import { type AutomationTrigger, ROW_EVENTS, type RowsTrigger, type TimeTrigger } from '@entities/memo/automation/automation.schema'
import { listProperties } from '@entities/memo/database/database-parts'
import type { MemoSource } from '@entities/memo/database/database.schema'
import { createRepeat, findRepeatChoice, REPEAT_CHOICES } from '@entities/memo/reminder/reminder-choices'
import { ChoiceChips } from '@features/memo/row-filter/choice-chips'
import { FilterEditor } from '@features/memo/row-filter/filter-editor'
import { formatLocalDateTime } from '@shared/lib/date'
import { addDaysToDateOnly, toDateOnly } from '@shared/lib/date-only'
import { getLocalTimeZone } from '@shared/lib/get-local-time-zone'
import { DateInput } from '@shared/ui/date-input'
import { FormField } from '@shared/ui/form-field'
import { OptionSelect } from '@shared/ui/option-select'
import { TimeSelect } from '@shared/ui/time-select'

type FieldsProps<Trigger> = { trigger: Trigger; source: MemoSource; onChange: (trigger: AutomationTrigger) => void }

/** What another app has chosen. It can be kept, but not chosen. */
const OTHER = 'other'
const FIRST_TIME = '09:00'
const DAY_LENGTH = 10
const MINUTE_STEP = 5
const UNCHANGING_TYPES: readonly string[] = ['rollup', 'formula', 'unique_id', 'created_time', 'created_by', 'edited_time', 'edited_by', 'button']

export const createRowsTrigger = (): RowsTrigger => ({ type: 'rows', on: ['added'], propertyIds: [], filter: null })

const createMoment = (day: string, time: string) => new Date(`${day}T${time}:00`).toISOString()

export const createTimeTrigger = (): TimeTrigger => ({
    type: 'time',
    startsAt: createMoment(addDaysToDateOnly(toDateOnly(new Date()), 1), FIRST_TIME),
    timeZone: getLocalTimeZone(),
    repeat: createRepeat('daily'),
})

/** Which changes of which rows count. */
export const RowsTriggerFields: FC<FieldsProps<RowsTrigger>> = ({ trigger, source, onChange }) => {
    const t = useTranslations('memo.automation')

    const properties = listProperties(source)
    const filter = trigger.filter ?? { match: 'all' as const, conditions: [] }

    return (
        <>
            <div className='flex flex-col gap-1.5'>
                <p className='text-xs leading-4 font-medium'>{t('event')}</p>
                <ChoiceChips
                    label={t('event')}
                    choices={ROW_EVENTS.map((event) => ({ id: event, name: t(`rowEvent.${event}`) }))}
                    chosen={trigger.on}
                    onChange={(ids) => onChange({ ...trigger, on: ROW_EVENTS.filter((event) => ids.includes(event)) })}
                />
            </div>
            {trigger.on.includes('edited') ? (
                <div className='flex flex-col gap-1.5'>
                    <p className='text-xs leading-4 font-medium'>{t('properties')}</p>
                    <ChoiceChips
                        label={t('properties')}
                        choices={properties.filter(({ type }) => !UNCHANGING_TYPES.includes(type)).map(({ id, name }) => ({ id, name }))}
                        chosen={trigger.propertyIds}
                        onChange={(propertyIds) => onChange({ ...trigger, propertyIds: [...propertyIds] })}
                    />
                    <p className='text-2xs leading-4 text-muted-foreground'>{t('propertiesHint')}</p>
                </div>
            ) : null}
            <div className='flex flex-col gap-1.5'>
                <p className='text-xs leading-4 font-medium'>{t('onlyRows')}</p>
                <div className='border border-border'>
                    <FilterEditor
                        label={t('onlyRows')}
                        filter={filter}
                        properties={properties}
                        onChange={(next) => onChange({ ...trigger, filter: next })}
                    />
                </div>
                <p className='text-2xs leading-4 text-muted-foreground'>{t('onlyRowsHint')}</p>
            </div>
        </>
    )
}

/** When it happens for the first time, and how often after that. */
export const TimeTriggerFields: FC<Omit<FieldsProps<TimeTrigger>, 'source'>> = ({ trigger, onChange }) => {
    const id = useId()
    const t = useTranslations('memo')

    const start = formatLocalDateTime(trigger.startsAt)
    const day = start.slice(0, DAY_LENGTH)
    const time = start.slice(-FIRST_TIME.length)
    const choice = findRepeatChoice(trigger.repeat) ?? OTHER

    const changeStart = (nextDay: string, nextTime: string) =>
        onChange({ ...trigger, startsAt: createMoment(nextDay, nextTime), timeZone: getLocalTimeZone() })

    return (
        <>
            <FormField label={t('reminderRepeat')} htmlFor={`${id}-repeat`}>
                <OptionSelect
                    id={`${id}-repeat`}
                    options={[
                        ...REPEAT_CHOICES.map((value) => ({ value, label: t(`repeat.${value}`) })),
                        ...(choice === OTHER ? [{ value: OTHER, label: t('repeatOther') } as const] : []),
                    ]}
                    value={choice}
                    onValueChange={(next) => next !== OTHER && onChange({ ...trigger, repeat: createRepeat(next) })}
                />
            </FormField>
            <FormField label={t('templateRepeatStart')} htmlFor={`${id}-day`}>
                <div className='flex items-center gap-2'>
                    <DateInput
                        id={`${id}-day`}
                        ariaLabel={t('templateRepeatDay')}
                        value={day}
                        onChange={(next) => changeStart(next, time)}
                        className='flex-1'
                    />
                    <TimeSelect
                        value={time}
                        labels={{ hour: t('database.hour'), minute: t('database.minute') }}
                        minuteStep={MINUTE_STEP}
                        onChange={(next) => changeStart(day, next)}
                    />
                </div>
            </FormField>
        </>
    )
}
