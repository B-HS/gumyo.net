'use client'

import type { Editor } from '@tiptap/core'
import { useEditorState } from '@tiptap/react'
import { CalendarDays, CalendarPlus, Copy, Phone } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { useCalendarUse } from '@features/memo/calendar/use-calendar-use'
import { closeDetected, readOpenedPart } from '@features/memo/detected/detected-parts'
import { type DetectedDay, readDetectedDay } from '@features/memo/detected/find-detected'
import { copyText } from '@shared/lib/copy-text'
import { fromDateOnly, toDateOnly } from '@shared/lib/date-only'
import { getLocalTimeZone } from '@shared/lib/get-local-time-zone'

type DetectedMenuProps = {
    editor: Editor
    /** Makes an event on a day. Missing where there is no room for one. */
    onEventRequest?: (day: string) => void
}

const toMoment = ({ day, time }: DetectedDay) => {
    const date = fromDateOnly(day)
    if (time === null || date === undefined) return { from: day }
    date.setHours(time.hour, time.minute)
    return { from: date.toISOString(), timeZone: getLocalTimeZone() }
}

/** What can be done with a date or a phone number that was pressed. The focus stays in the text. */
export const DetectedMenu: FC<DetectedMenuProps> = ({ editor, onEventRequest }) => {
    const t = useTranslations('memo')
    const { isOn } = useCalendarUse()
    const place = useEditorState({
        editor,
        selector: ({ editor: { state, view, isEditable } }) => {
            const part = readOpenedPart(state)
            if (part === null || !state.selection.empty) return null
            const { left, bottom } = view.coordsAtPos(part.from)
            const frame = view.dom.getBoundingClientRect()
            return { part, isEditable, left: left - frame.left, top: bottom - frame.top }
        },
    })

    if (place === null) return null
    const { part, isEditable, left, top } = place

    const turnIntoDate = ({ from, to, text }: { from: number; to: number; text: string }) => {
        const found = readDetectedDay(text, toDateOnly(new Date()))
        if (found !== null)
            editor
                .chain()
                .focus()
                .insertContentAt({ from, to }, { type: 'dateMention', attrs: toMoment(found) })
                .run()
    }

    const createEvent = (text: string) => {
        const found = readDetectedDay(text, toDateOnly(new Date()))
        closeDetected(editor)
        if (found !== null) onEventRequest?.(found.day)
    }

    const copyNumber = (number: string) => {
        closeDetected(editor)
        void copyText(number, { success: t('detected.copied'), error: t('blockLink.failed') })
    }

    const renderActions = () => {
        if (part.type === 'phone')
            return (
                <>
                    <Button type='button' variant='ghost' size='sm' asChild>
                        <a href={`tel:${part.number}`} onClick={() => closeDetected(editor)}>
                            <Phone aria-hidden='true' />
                            {t('detected.call')}
                        </a>
                    </Button>
                    <Button type='button' variant='ghost' size='sm' onClick={() => copyNumber(part.number)}>
                        <Copy aria-hidden='true' />
                        {t('detected.copy')}
                    </Button>
                </>
            )
        return (
            <>
                {isEditable ? (
                    <Button type='button' variant='ghost' size='sm' onClick={() => turnIntoDate(part)}>
                        <CalendarDays aria-hidden='true' />
                        {t('detected.date')}
                    </Button>
                ) : null}
                {isOn && onEventRequest !== undefined ? (
                    <Button type='button' variant='ghost' size='sm' onClick={() => createEvent(part.text)}>
                        <CalendarPlus aria-hidden='true' />
                        {t('detected.event')}
                    </Button>
                ) : null}
            </>
        )
    }

    return (
        <div
            role='group'
            aria-label={t('detected.title')}
            data-slot='detected-menu'
            style={{ insetInlineStart: `min(${left}px, 100% - 14rem)`, top: `${top + 4}px` }}
            className='absolute z-10 flex border border-border bg-popover shadow-lg empty:hidden print:hidden'
            onMouseDown={(event) => event.preventDefault()}>
            {renderActions()}
        </div>
    )
}
