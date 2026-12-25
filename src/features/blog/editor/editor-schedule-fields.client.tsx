'use client'

import type { FC } from 'react'
import { EDITOR_ELEMENT_ID, KST_LABEL, SCHEDULE_STEP_MINUTES } from '@features/blog/editor/editor.constant'
import { useEditorSession } from '@features/blog/editor/use-editor-session'
import { DateInput } from '@shared/ui/date-input'
import { FormField } from '@shared/ui/form-field'
import { TimeSelect } from '@shared/ui/time-select'

const TIME_LABELS = { hour: '예약 시', minute: '예약 분' } as const
const SCHEDULE_ERROR_ID = `${EDITOR_ELEMENT_ID.SCHEDULE_DATE}-error`

export const EditorScheduleFields: FC = () => {
    const { schedule, setSchedule, scheduleError, operation } = useEditorSession()

    const isLocked = operation !== null
    const errorProps = scheduleError ? { 'aria-invalid': true, 'aria-describedby': SCHEDULE_ERROR_ID } : {}

    return (
        <FormField
            label='예약 시각'
            htmlFor={EDITOR_ELEMENT_ID.SCHEDULE_DATE}
            labelAside={<span className='font-mono'>{KST_LABEL} · UTC+9</span>}
            error={scheduleError ?? undefined}>
            <div data-slot='editor-schedule' className='flex min-w-0 items-center gap-1.5'>
                <DateInput
                    {...errorProps}
                    id={EDITOR_ELEMENT_ID.SCHEDULE_DATE}
                    ariaLabel='예약 날짜'
                    value={schedule.date}
                    onChange={(date) => setSchedule({ ...schedule, date })}
                    disabled={isLocked}
                    className='flex-1'
                />
                <TimeSelect
                    {...errorProps}
                    value={schedule.time}
                    labels={TIME_LABELS}
                    minuteStep={SCHEDULE_STEP_MINUTES}
                    isDisabled={isLocked}
                    onChange={(time) => setSchedule({ ...schedule, time })}
                />
            </div>
        </FormField>
    )
}
