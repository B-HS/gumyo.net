'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { type AutomationTrigger, ROW_EVENTS, type RowsTrigger, type TimeTrigger } from '@entities/memo/automation/automation.schema'
import { listProperties } from '@entities/memo/database/database-parts'
import type { MemoSource } from '@entities/memo/database/database.schema'
import { createRepeat } from '@entities/memo/reminder/reminder-choices'
import { RequiredRepeatField } from '@features/memo/repeat/repeat-field'
import { StartField } from '@features/memo/repeat/start-field'
import { ChoiceChips } from '@features/memo/row-filter/choice-chips'
import { FilterEditor } from '@features/memo/row-filter/filter-editor'
import { addDaysToDateOnly, toDateOnly } from '@shared/lib/date-only'
import { getLocalTimeZone } from '@shared/lib/get-local-time-zone'
import { createLocalMoment, FIRST_TIME, readLocalMoment } from '@shared/memo/lib/local-moment'

type FieldsProps<Trigger> = { trigger: Trigger; source: MemoSource; onChange: (trigger: AutomationTrigger) => void }

const UNCHANGING_TYPES: readonly string[] = ['rollup', 'formula', 'unique_id', 'created_time', 'created_by', 'edited_time', 'edited_by', 'button']

export const createRowsTrigger = (): RowsTrigger => ({ type: 'rows', on: ['added'], propertyIds: [], filter: null })

export const createTimeTrigger = (): TimeTrigger => ({
    type: 'time',
    startsAt: createLocalMoment(addDaysToDateOnly(toDateOnly(new Date()), 1), FIRST_TIME),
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
export const TimeTriggerFields: FC<Omit<FieldsProps<TimeTrigger>, 'source'>> = ({ trigger, onChange }) => (
    <>
        <RequiredRepeatField repeat={trigger.repeat} onChange={(repeat) => onChange({ ...trigger, repeat })} />
        <StartField
            {...readLocalMoment(trigger.startsAt)}
            onChange={(day, time) => onChange({ ...trigger, startsAt: createLocalMoment(day, time), timeZone: getLocalTimeZone() })}
        />
    </>
)
