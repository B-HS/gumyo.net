'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { useMemoSettings } from '@features/memo/memo-store/use-memo-settings'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { SettingSwitch } from '@features/memo/settings/setting-switch'

/** For whoever writes programs with the API. */
export const DeveloperSettings: FC = () => {
    const t = useTranslations('memo')
    const { settings } = useMemoState()
    const { changeSettings } = useMemoSettings()

    return (
        <SettingSwitch
            name='ids'
            label={t('pageId.setting')}
            description={t('pageId.settingHint')}
            isOn={settings.client.copiesIds === true}
            onChange={(copiesIds) => changeSettings({ client: { copiesIds } })}
        />
    )
}
