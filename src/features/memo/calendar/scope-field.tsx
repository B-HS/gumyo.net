'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { RecurrenceScope } from '@entities/hub-calendar/hub-calendar.validate'
import { RecurrenceScopeField } from '@features/calendar-event-form/recurrence-scope-field'

type ScopeFieldProps = { value: RecurrenceScope; onChange: (scope: RecurrenceScope) => void }

export const ScopeField: FC<ScopeFieldProps> = (props) => {
    const t = useTranslations('memo.event')

    return (
        <RecurrenceScopeField
            {...props}
            isLabelShown
            label={t('scopeTitle')}
            options={{ one: t('scope.one'), following: t('scope.following'), all: t('scope.all') }}
        />
    )
}
