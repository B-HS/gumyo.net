'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { WEEK_STARTS } from '@entities/memo/settings/settings.schema'
import { useCalendarUse } from '@features/memo/calendar/use-calendar-use'
import { useMemoSettings } from '@features/memo/memo-store/use-memo-settings'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { SettingChoice } from '@features/memo/settings/setting-choice'
import { SettingSwitch } from '@features/memo/settings/setting-switch'
import { createSettingId } from '@shared/memo/lib/memo-route'
import { OptionSelect } from '@shared/ui/option-select'
import { SettingsRow } from '@shared/ui/settings-row'

/** Where days and weeks begin, and whether the calendar is among the memos. */
export const CalendarSettings: FC = () => {
    const t = useTranslations('memo')
    const { settings } = useMemoState()
    const { changeSettings } = useMemoSettings()
    const { isOn, choose } = useCalendarUse()

    const zoneId = createSettingId('time-zone')
    const zones = [...new Set([...Intl.supportedValuesOf('timeZone'), settings.timeZone])].toSorted()

    return (
        <>
            <SettingSwitch
                name='events'
                label={t('event.setting')}
                description={t('event.settingHint')}
                isOn={settings.showsCalendar ?? isOn}
                onChange={(showsCalendar) => void choose(showsCalendar)}
            />
            <SettingChoice
                name='week'
                label={t('settingsWeek')}
                description={t('settingsWeekHint')}
                options={WEEK_STARTS.map((day) => ({ value: day, label: t(`weekStart.${day}`) }))}
                value={settings.weekStartsOn}
                onChange={(weekStartsOn) => changeSettings({ weekStartsOn })}
            />
            <SettingsRow
                label={t('settingsPage.timeZone')}
                htmlFor={zoneId}
                description={t('settingsPage.timeZoneHint')}
                descriptionId={`${zoneId}-hint`}
                controlClassName='@3xl/settings:w-72'>
                <OptionSelect
                    id={zoneId}
                    aria-describedby={`${zoneId}-hint`}
                    options={zones.map((zone) => ({ value: zone, label: zone.replaceAll('_', ' ') }))}
                    value={settings.timeZone}
                    onValueChange={(timeZone) => changeSettings({ timeZone })}
                />
            </SettingsRow>
        </>
    )
}
