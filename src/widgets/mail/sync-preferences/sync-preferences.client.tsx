'use client'

import { hasLocale, useLocale, useTranslations } from 'next-intl'
import { useTheme } from 'next-themes'
import { type FC, useSyncExternalStore } from 'react'
import { Label } from '@sharpening/core/components/label'
import { NativeSelect } from '@sharpening/core/components/native-select'
import {
    AUTOSYNC_OPTIONS,
    getAutosyncOption,
    getAutosyncServerOption,
    setAutosyncOption,
    subscribeAutosyncOption,
} from '@entities/mailbox/mailbox-autosync-setting'
import { useIsHydrated } from '@shared/hooks/use-is-hydrated'
import { LOCALE_NAME } from '@shared/i18n/locale'
import { usePathname, useRouter } from '@shared/mail/i18n/navigation'
import { mailRouting } from '@shared/mail/i18n/routing'

const THEME_OPTIONS = ['light', 'dark', 'system'] as const
const DEFAULT_THEME_OPTION = 'system'
const ROW_CLASS = 'flex items-center justify-between gap-4 border-b border-border px-4 py-3 last:border-b-0'
const TEXT_CLASS = 'flex min-w-0 flex-col gap-1'
const DESCRIPTION_CLASS = 'text-2xs text-muted-foreground'
const SELECT_CLASS = 'w-36 shrink-0'

export const SyncPreferences: FC = () => {
    const t = useTranslations()
    const locale = useLocale()
    const router = useRouter()
    const pathname = usePathname()
    const { theme, setTheme } = useTheme()
    const isHydrated = useIsHydrated()
    const autosync = useSyncExternalStore(subscribeAutosyncOption, getAutosyncOption, getAutosyncServerOption)

    const storedTheme = THEME_OPTIONS.find((option) => option === theme) ?? DEFAULT_THEME_OPTION

    const handleAutosyncChange = (value: string) => {
        const option = AUTOSYNC_OPTIONS.find((item) => item === value)
        if (option) setAutosyncOption(option)
    }

    const handleLocaleChange = (value: string) => {
        if (hasLocale(mailRouting.locales, value)) router.replace(pathname, { locale: value })
    }

    return (
        <div className='flex flex-col'>
            <div className={ROW_CLASS}>
                <div className={TEXT_CLASS}>
                    <Label htmlFor='autosync'>{t('settings.autoSync')}</Label>
                    <p id='autosync-desc' className={DESCRIPTION_CLASS}>
                        {t('settings.autoSyncDesc')}
                    </p>
                </div>
                <NativeSelect
                    id='autosync'
                    aria-describedby='autosync-desc'
                    className={SELECT_CLASS}
                    value={autosync}
                    onChange={({ target }) => handleAutosyncChange(target.value)}>
                    {AUTOSYNC_OPTIONS.map((option) => (
                        <option key={option} value={option}>
                            {option === 'off' ? t('settings.autoSyncOff') : t('settings.autoSyncMinutes', { count: Number(option) })}
                        </option>
                    ))}
                </NativeSelect>
            </div>
            <div className={ROW_CLASS}>
                <div className={TEXT_CLASS}>
                    <Label htmlFor='language'>{t('settings.language')}</Label>
                    <p id='language-desc' className={DESCRIPTION_CLASS}>
                        {t('settings.languageDesc')}
                    </p>
                </div>
                <NativeSelect
                    id='language'
                    aria-describedby='language-desc'
                    className={SELECT_CLASS}
                    value={locale}
                    onChange={({ target }) => handleLocaleChange(target.value)}>
                    {mailRouting.locales.map((option) => (
                        <option key={option} value={option}>
                            {LOCALE_NAME[option]}
                        </option>
                    ))}
                </NativeSelect>
            </div>
            <div className={ROW_CLASS}>
                <div className={TEXT_CLASS}>
                    <Label htmlFor='theme'>{t('mail.theme.title')}</Label>
                    <p id='theme-desc' className={DESCRIPTION_CLASS}>
                        {t('settings.themeDesc')}
                    </p>
                </div>
                <NativeSelect
                    id='theme'
                    aria-describedby='theme-desc'
                    className={SELECT_CLASS}
                    value={isHydrated ? storedTheme : DEFAULT_THEME_OPTION}
                    disabled={!isHydrated}
                    onChange={({ target }) => setTheme(target.value)}>
                    {THEME_OPTIONS.map((option) => (
                        <option key={option} value={option}>
                            {t(`mail.theme.${option}`)}
                        </option>
                    ))}
                </NativeSelect>
            </div>
        </div>
    )
}
