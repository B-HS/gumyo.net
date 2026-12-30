'use client'

import { ExternalLink } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { TOKENS_HREF } from '@features/memo/connect-guide/connect-snippet'
import { useMemoSettings } from '@features/memo/memo-store/use-memo-settings'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { SettingSwitch } from '@features/memo/settings/setting-switch'
import { SettingsRow } from '@shared/ui/settings-row'

/** For whoever writes programs with the API. */
export const DeveloperSettings: FC = () => {
    const t = useTranslations('memo')
    const { settings } = useMemoState()
    const { changeSettings } = useMemoSettings()

    return (
        <>
            <SettingSwitch
                name='ids'
                label={t('pageId.setting')}
                description={t('pageId.settingHint')}
                isOn={settings.client.copiesIds === true}
                onChange={(copiesIds) => changeSettings({ client: { copiesIds } })}
            />
            <SettingsRow label={t('settingsPage.tokens')} description={t('settingsPage.tokensHint')}>
                <Button asChild variant='outline' size='sm' className='self-start'>
                    <a href={TOKENS_HREF} target='_blank' rel='noreferrer' aria-label={t('connectGuide.openTokens')}>
                        <ExternalLink aria-hidden='true' />
                        {t('settingsPage.open')}
                    </a>
                </Button>
            </SettingsRow>
        </>
    )
}
