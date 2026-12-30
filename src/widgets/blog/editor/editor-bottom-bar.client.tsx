'use client'

import { CalendarClock, FileCheck2, Save, Send } from 'lucide-react'
import type { FC } from 'react'
import { Marker, type MarkerProps } from '@sharpening/core/components/marker'
import { POST_REQUIRED_FIELD_LABEL } from '@entities/post/post-status.constant'
import type { EditorPostStatus, EditorSession } from '@features/blog/editor/editor.type'
import { useEditorSession } from '@features/blog/editor/use-editor-session'
import { SAVE_BAR_TEXT } from '@shared/constants/save-bar-text'
import { formatKstTime } from '@shared/lib/date'
import { BarButton } from '@shared/ui/bar-button'
import { BottomBar } from '@shared/ui/bottom-bar'

type SaveMarker = { state: 'saving' | 'conflict' | 'failed' | 'dirty' | 'saved'; tone: MarkerProps['tone']; label: string }

const DRAFT_SAVED_PREFIX = '작업본 '

const resolveSaveMarker = ({ isSaving, problem, isDirty, lastSavedAt, saved }: EditorSession): SaveMarker | null => {
    if (isSaving) return { state: 'saving', tone: 'neutral', label: SAVE_BAR_TEXT.ko.saving }
    if (problem?.kind === 'conflict') return { state: 'conflict', tone: 'destructive', label: SAVE_BAR_TEXT.ko.conflict }
    if (problem?.kind === 'unconfirmed') return { state: 'failed', tone: 'destructive', label: '저장 확인 필요' }
    if (problem?.kind === 'incomplete') {
        const missingLabels = problem.fields.map((field) => POST_REQUIRED_FIELD_LABEL[field]).join(', ')
        return { state: 'dirty', tone: 'warning', label: `${SAVE_BAR_TEXT.ko.dirty} · ${missingLabels} 비어 있음` }
    }
    if (problem?.kind === 'invalid' || (problem?.kind === 'error' && problem.intent === 'save'))
        return { state: 'failed', tone: 'destructive', label: SAVE_BAR_TEXT.ko.failed }
    if (isDirty) return { state: 'dirty', tone: 'warning', label: SAVE_BAR_TEXT.ko.dirty }
    if (!lastSavedAt) return null

    return {
        state: 'saved',
        tone: 'success',
        label: `${saved.hasDraft ? DRAFT_SAVED_PREFIX : ''}${SAVE_BAR_TEXT.ko.saved} ${formatKstTime(lastSavedAt)}`,
    }
}

const resolvePublishButton = (status: EditorPostStatus, isScheduleMode: boolean) => {
    if (status === 'published') return { slot: 'editor-save-update', label: '변경 발행', icon: <FileCheck2 /> }

    const icon = isScheduleMode ? <CalendarClock /> : <Send />
    if (status === 'scheduled') return { slot: 'editor-save-publish', label: isScheduleMode ? '예약 변경' : '지금 발행', icon }

    return { slot: 'editor-save-publish', label: isScheduleMode ? '예약 발행' : '발행', icon }
}

export const EditorBottomBar: FC = () => {
    const session = useEditorSession()
    const { saved, schedule, operation, requestPublish, requestSaveNow } = session

    const saveMarker = resolveSaveMarker(session)
    const publishButton = resolvePublishButton(saved.status, schedule.mode === 'schedule')

    return (
        <BottomBar
            status={
                <div role='status' className='flex min-w-0'>
                    {saveMarker ? (
                        <Marker
                            data-slot={saveMarker.state === 'dirty' ? 'editor-dirty-marker' : 'editor-save-marker'}
                            data-state={saveMarker.state}
                            tone={saveMarker.tone}
                            label={saveMarker.label}
                            title={saveMarker.label}
                            className='min-w-0 *:last:truncate *:last:leading-normal'
                        />
                    ) : null}
                </div>
            }
            actions={
                <>
                    {saved.status === 'published' ? null : (
                        <BarButton
                            data-slot='editor-save-draft'
                            label='초안 저장'
                            icon={<Save />}
                            isBusy={operation === 'save'}
                            isBlocked={operation !== null && operation !== 'save'}
                            onClick={requestSaveNow}
                        />
                    )}
                    <BarButton
                        data-slot={publishButton.slot}
                        tone='signal'
                        label={publishButton.label}
                        icon={publishButton.icon}
                        isBusy={operation === 'publish'}
                        isBlocked={operation !== null && operation !== 'publish'}
                        onClick={requestPublish}
                    />
                </>
            }
        />
    )
}
