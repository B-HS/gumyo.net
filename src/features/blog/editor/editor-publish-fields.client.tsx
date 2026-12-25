'use client'

import { CalendarClock, Send } from 'lucide-react'
import type { FC } from 'react'
import { Field, FieldLabel } from '@sharpening/core/components/field'
import { createDefaultSchedule } from '@features/blog/editor/create-default-schedule'
import type { PublishMode } from '@features/blog/editor/editor.type'
import { EditorPublishStatus } from '@features/blog/editor/editor-publish-status.client'
import { EditorScheduleFields } from '@features/blog/editor/editor-schedule-fields.client'
import { useEditorSession } from '@features/blog/editor/use-editor-session'
import { SegmentedControl, type SegmentedOption } from '@shared/ui/segmented-control'

const PUBLISH_MODE_LABEL_ID = 'editor-publish-mode-label'
const PUBLISH_MODE_OPTIONS: readonly SegmentedOption<PublishMode>[] = [
    {
        value: 'now',
        label: (
            <>
                <Send aria-hidden='true' />
                즉시
            </>
        ),
    },
    {
        value: 'schedule',
        label: (
            <>
                <CalendarClock aria-hidden='true' />
                예약
            </>
        ),
    },
]

export const EditorPublishFields: FC = () => {
    const { saved, schedule, setSchedule, operation } = useEditorSession()

    const isModeShown = saved.status !== 'published'

    const handleModeChange = (mode: PublishMode) => {
        const isDefaultNeeded = mode === 'schedule' && !(schedule.date && schedule.time)
        setSchedule({ ...schedule, ...(isDefaultNeeded ? createDefaultSchedule(Date.now()) : {}), mode })
    }

    return (
        <div data-slot='editor-publish' className='flex flex-col gap-3 border-b border-border p-3.5'>
            <EditorPublishStatus />
            {isModeShown ? (
                <Field>
                    <FieldLabel id={PUBLISH_MODE_LABEL_ID}>발행 시점</FieldLabel>
                    <SegmentedControl
                        options={PUBLISH_MODE_OPTIONS}
                        value={schedule.mode}
                        onChange={handleModeChange}
                        aria-labelledby={PUBLISH_MODE_LABEL_ID}
                        disabled={operation !== null}
                        className='self-start'
                    />
                </Field>
            ) : null}
            {isModeShown && schedule.mode === 'schedule' ? <EditorScheduleFields /> : null}
        </div>
    )
}
