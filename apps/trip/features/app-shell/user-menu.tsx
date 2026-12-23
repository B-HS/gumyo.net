'use client'

import { BotIcon, KeyRoundIcon, LogOutIcon, SettingsIcon, UserIcon } from 'lucide-react'
import { hasLocale, useLocale, useTranslations } from 'next-intl'
import { Link, usePathname, useRouter } from '@/i18n/navigation'
import { routing } from '@/i18n/routing'
import type { FC } from 'react'
import { setMotionPreference, useMotionPreference } from '@/shared/hooks/use-motion-preference'
import { AI_SETTINGS_PATH, DEVELOPER_API_SETTINGS_PATH, PROFILE_SETTINGS_PATH } from '@/shared/constant/route'
import { cn } from '@/shared/lib/utils'
import { Avatar, AvatarFallback, AvatarImage } from '@sharpening/core/components/avatar'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@sharpening/core/components/dropdown-menu'
import { Label } from '@sharpening/core/components/label'
import { Switch } from '@sharpening/core/components/switch'
import { ThemeToggle } from '@/shared/ui/theme-toggle'

type UserMenuProps = {
    name: string
    email: string
    username: string | null
    image: string | null
    isCollapsed: boolean
    isAiEnabled: boolean
    onSignOut: () => void
}

const MOTION_PREFERENCE_TOGGLE_ID = 'user-menu-motion-preference'

const MotionPreferenceToggle: FC = () => {
    const t = useTranslations('common.userMenu')
    const motionPreference = useMotionPreference()

    return (
        <div className='flex items-center justify-between gap-2 px-2 py-1.5 text-xs'>
            <Label className='font-normal' htmlFor={MOTION_PREFERENCE_TOGGLE_ID}>
                {t('reduceMotion')}
            </Label>
            <Switch
                id={MOTION_PREFERENCE_TOGGLE_ID}
                checked={motionPreference === 'reduced'}
                onCheckedChange={(isReduced) => setMotionPreference(isReduced ? 'reduced' : 'full')}
            />
        </div>
    )
}

export const UserMenu: FC<UserMenuProps> = ({ name, email, username, image, isCollapsed, isAiEnabled, onSignOut }) => {
    const t = useTranslations('common.userMenu')
    const tLocale = useTranslations('common.localeSwitcher')
    const locale = useLocale()
    const pathname = usePathname()
    const router = useRouter()

    const handleLocaleChange = (next: string) => {
        if (hasLocale(routing.locales, next)) router.replace(pathname, { locale: next })
    }

    return (
        <div
            className={cn(
                'flex h-[calc(var(--sp-dim-header-height)+1px)] shrink-0 items-center border-t border-sidebar-border px-3',
                isCollapsed && 'justify-center px-0',
            )}>
            <DropdownMenu>
                <DropdownMenuTrigger
                    className={cn(
                        'flex h-9 w-full items-center gap-2 px-0 text-left text-sm font-medium text-sidebar-foreground outline-none',
                        'hover:text-sidebar-accent-foreground focus-visible:ring-3 focus-visible:ring-sidebar-ring',
                        isCollapsed && 'justify-center',
                    )}
                    aria-label={t('accountMenu')}>
                    <Avatar className='size-6'>
                        {image && <AvatarImage src={image} alt='' />}
                        <AvatarFallback>{name.slice(0, 1)}</AvatarFallback>
                    </Avatar>
                    {!isCollapsed && <span className='truncate'>{name}</span>}
                </DropdownMenuTrigger>
                <DropdownMenuContent className='w-56' align='start' side='top' sideOffset={8}>
                    <DropdownMenuLabel className='flex flex-col gap-0.5 tracking-normal normal-case'>
                        <span className='truncate font-medium'>{username ?? name}</span>
                        <span className='truncate text-xs font-normal text-muted-foreground'>{email}</span>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <div className='flex items-center justify-between gap-2 px-2 py-1.5 text-xs'>
                        <span>{t('theme')}</span>
                        <ThemeToggle variant='outline' />
                    </div>
                    <MotionPreferenceToggle />
                    <DropdownMenuRadioGroup aria-label={tLocale('menuAria')} value={locale} onValueChange={handleLocaleChange}>
                        {routing.locales.map((item) => (
                            <DropdownMenuRadioItem key={item} value={item}>
                                {tLocale(`names.${item}`)}
                            </DropdownMenuRadioItem>
                        ))}
                    </DropdownMenuRadioGroup>
                    <DropdownMenuSeparator />
                    {username !== null && (
                        <DropdownMenuItem asChild>
                            <Link href={`/u/${username}`}>
                                <UserIcon />
                                {t('profile')}
                            </Link>
                        </DropdownMenuItem>
                    )}
                    <DropdownMenuItem asChild>
                        <Link href={PROFILE_SETTINGS_PATH}>
                            <SettingsIcon />
                            {t('profileSettings')}
                        </Link>
                    </DropdownMenuItem>
                    {isAiEnabled && (
                        <DropdownMenuItem asChild>
                            <Link href={AI_SETTINGS_PATH}>
                                <BotIcon />
                                {t('aiSettings')}
                            </Link>
                        </DropdownMenuItem>
                    )}
                    <DropdownMenuItem asChild>
                        <Link href={DEVELOPER_API_SETTINGS_PATH}>
                            <KeyRoundIcon />
                            {t('apiSettings')}
                        </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={onSignOut}>
                        <LogOutIcon />
                        {t('signOut')}
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
    )
}
