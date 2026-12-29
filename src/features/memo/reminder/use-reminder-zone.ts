'use client'

import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { useMemoSettings } from '@features/memo/memo-store/use-memo-settings'

const ZONE_SETTING = 'timeZone'

/** The hub rings for a day at nine in the zone of the user. Until they choose one, that is the one of the browser in which they made a reminder. */
export const useReminderZone = () => {
    const { settings } = useMemoState()
    const { changeSettings } = useMemoSettings()

    const settle = () => {
        const { timeZone } = Intl.DateTimeFormat().resolvedOptions()
        if (!settings.chosen.includes(ZONE_SETTING) && settings.timeZone !== timeZone) void changeSettings({ timeZone })
    }

    return { settle }
}
