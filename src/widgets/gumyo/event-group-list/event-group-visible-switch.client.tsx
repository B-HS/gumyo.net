'use client'

import type { FC } from 'react'
import { Switch } from '@sharpening/core/components/switch'
import { useUpdateGroup } from '@entities/hub-calendar/hub-calendar.query'
import type { CalendarGroup } from '@entities/hub-calendar/hub-calendar.type'

type EventGroupVisibleSwitchProps = { group: CalendarGroup }

/** Sends the wanted value, not a flip, and locks only its own row meanwhile. */
export const EventGroupVisibleSwitch: FC<EventGroupVisibleSwitchProps> = ({ group: { id, name, isVisible } }) => {
    const { mutate, isPending, variables } = useUpdateGroup()

    const handleChange = (nextIsVisible: boolean) => {
        if (!isPending) mutate({ id, changes: { isVisible: nextIsVisible } })
    }

    return (
        <Switch
            aria-label={`${name} 보임`}
            aria-busy={isPending || undefined}
            aria-disabled={isPending || undefined}
            checked={isPending ? (variables.changes.isVisible ?? isVisible) : isVisible}
            onCheckedChange={handleChange}
            className='align-middle aria-disabled:cursor-progress aria-disabled:opacity-40'
        />
    )
}
