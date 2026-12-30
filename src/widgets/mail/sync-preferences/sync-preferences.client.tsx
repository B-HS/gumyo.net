'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useTheme } from 'next-themes'
import type { FC } from 'react'
import { AUTOSYNC_OPTIONS, setAutosyncOption, useAutosyncOption } from '@entities/mailbox/mailbox-autosync-setting'
import { useIsHydrated } from '@shared/hooks/use-is-hydrated'
import { LOCALE_NAME } from '@shared/i18n/locale'
import { usePathname, useRouter } from '@shared/mail/i18n/navigation'
import { mailRouting } from '@shared/mail/i18n/routing'
import { OptionSelect } from '@shared/ui/option-select'
import { SettingsRow } from '@shared/ui/settings-row'
import { THEME_MODES } from '@shared/ui/theme-mode.constant'

const DEFAULT_THEME_MODE = 'system'

export const SyncPreferences: FC = () => {
    const t = useTranslations()
    const locale = useLocale()
    const router = useRouter()
    const pathname = usePathname()
    const { theme, setTheme } = useTheme()
    const isHydrated = useIsHydrated()
    const autosync = useAutosyncOption()

    const storedTheme = THEME_MODES.find((mode) => mode === theme) ?? DEFAULT_THEME_MODE

    const autosyncOptions = AUTOSYNC_OPTIONS.map((option) => ({
        value: option,
        label: option === 'off' ? t('settings.autoSyncOff') : t('settings.autoSyncMinutes', { count: Number(option) }),
    }))
    const localeOptions = mailRouting.locales.map((option) => ({ value: option, label: LOCALE_NAME[option] }))
    const themeOptions = THEME_MODES.map((mode) => ({ value: mode, label: t(`mail.theme.${mode}`) }))

    return (
        <div className='@container/settings -mb-px'>
            <SettingsRow label={t('settings.autoSync')} htmlFor='autosync' description={t('settings.autoSyncDesc')} descriptionId='autosync-desc'>
                <OptionSelect
                    id='autosync'
                    aria-describedby='autosync-desc'
                    options={autosyncOptions}
                    value={autosync}
                    onValueChange={setAutosyncOption}
                />
            </SettingsRow>
            <SettingsRow label={t('settings.language')} htmlFor='language' description={t('settings.languageDesc')} descriptionId='language-desc'>
                <OptionSelect
                    id='language'
                    aria-describedby='language-desc'
                    options={localeOptions}
                    value={locale}
                    onValueChange={(nextLocale) => router.replace(pathname, { locale: nextLocale })}
                />
            </SettingsRow>
            <SettingsRow label={t('mail.theme.title')} htmlFor='theme' description={t('settings.themeDesc')} descriptionId='theme-desc'>
                <OptionSelect
                    id='theme'
                    aria-describedby='theme-desc'
                    options={themeOptions}
                    value={isHydrated ? storedTheme : DEFAULT_THEME_MODE}
                    disabled={!isHydrated}
                    onValueChange={setTheme}
                />
            </SettingsRow>
        </div>
    )
}
