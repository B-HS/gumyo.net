'use client'

import { type FC, useState } from 'react'
import type { RecurrenceScope } from '@entities/hub-calendar/hub-calendar.validate'
import { RecurrenceScopeField } from '@features/calendar-event-form/recurrence-scope-field'
import { useCalendar } from '@features/calendar/calendar-context/calendar-context'
import type { ScopeRequest } from '@features/calendar/calendar-context/calendar-overlay.type'
import { useLastPresent } from '@features/calendar/calendar-context/use-last-present'
import { CALENDAR_MESSAGES } from '@shared/calendar/messages/ko'
import { formatDateOnlyRange } from '@shared/lib/date-only'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'

const DEFAULT_SCOPE: RecurrenceScope = 'one'

const { common, recurrenceScope: messages } = CALENDAR_MESSAGES

export const RecurrenceScopeDialog: FC = () => {
    const [choice, setChoice] = useState<{ request: ScopeRequest; scope: RecurrenceScope } | null>(null)
    const { overlay, scopeRequest, answerScope, focusGrid } = useCalendar()
    const request = useLastPresent(scopeRequest)

    if (request === null) return null

    const { event, action } = request
    const isDelete = action.type === 'delete'
    const title = isDelete ? messages.deleteTitle : messages.editTitle
    const scope = choice?.request === request ? choice.scope : DEFAULT_SCOPE

    const handleCloseAutoFocus = (closeEvent: Event) => {
        if (overlay?.kind === 'edit') return
        closeEvent.preventDefault()
        focusGrid()
    }

    return (
        <ConfirmDialog
            open={scopeRequest !== null}
            title={title}
            description={<span className='wrap-anywhere'>{`${event.title}, ${formatDateOnlyRange(event)}`}</span>}
            cancelLabel={common.cancel}
            confirmLabel={messages.apply}
            isDestructive={isDelete}
            onConfirm={() => answerScope(scope)}
            onOpenChange={() => void answerScope(null)}
            onCloseAutoFocus={handleCloseAutoFocus}>
            <RecurrenceScopeField
                label={title}
                options={messages.options}
                value={scope}
                onChange={(nextScope) => setChoice({ request, scope: nextScope })}
            />
        </ConfirmDialog>
    )
}
