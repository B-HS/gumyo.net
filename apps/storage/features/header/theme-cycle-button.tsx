'use client'

import { useSyncExternalStore, type FC } from 'react'
import { useTheme } from 'next-themes'
import { MonitorIcon, MoonIcon, SunIcon } from '@phosphor-icons/react'
import { Button } from '@sharpening/core/components/button'
import { useT } from '@shared/provider/i18n-provider'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { cn } from '@shared/util/utils'

const THEME_CYCLE = ['light', 'dark', 'system'] as const

type ThemeOption = (typeof THEME_CYCLE)[number]

const THEME_ICONS = {
    light: SunIcon,
    dark: MoonIcon,
    system: MonitorIcon,
}

const subscribeToNothing = () => () => {}
const getClientSnapshot = () => true
const getServerSnapshot = () => false

const toThemeOption = (theme: string | undefined): ThemeOption => THEME_CYCLE.find((option) => option === theme) ?? 'system'

const getNextThemeOption = (current: ThemeOption) => THEME_CYCLE[(THEME_CYCLE.indexOf(current) + 1) % THEME_CYCLE.length]

type ThemeCycleButtonProps = {
    className?: string
}

const ThemeCycleButton: FC<ThemeCycleButtonProps> = ({ className }) => {
    const { t } = useT()
    const { theme, setTheme } = useTheme()
    const isMounted = useSyncExternalStore(subscribeToNothing, getClientSnapshot, getServerSnapshot)

    if (!isMounted) {
        return (
            <Button type='button' variant='ghost' size='bar-icon' disabled aria-label={t.theme} className={cn(className, 'disabled:opacity-100')}>
                <span aria-hidden='true' className='size-3.5' />
            </Button>
        )
    }

    const themeNames = { light: t.themeLight, dark: t.themeDark, system: t.themeSystem }
    const current = toThemeOption(theme)
    const next = getNextThemeOption(current)
    const label = t.themeCycleLabel(themeNames[current], themeNames[next])
    const CurrentIcon = THEME_ICONS[current]

    return <BarIconButton label={label} icon={<CurrentIcon aria-hidden='true' />} onClick={() => setTheme(next)} className={className} />
}

export { ThemeCycleButton }
