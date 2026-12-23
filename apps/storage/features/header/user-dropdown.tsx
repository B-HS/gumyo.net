'use client'

import Link from 'next/link'
import { type FC, useId } from 'react'
import { HardDrivesIcon, SignOutIcon, UserIcon } from '@phosphor-icons/react'
import { Avatar, AvatarFallback, AvatarImage } from '@sharpening/core/components/avatar'
import { Button } from '@sharpening/core/components/button'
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
import { LOCALE_HTML_LANG, LOCALE_LABELS } from '@shared/constant/locale'
import { SUPPORTED_LOCALES, isValidLocale } from '@shared/i18n'
import { useAuth } from '@shared/provider/auth-provider'
import { useT } from '@shared/provider/i18n-provider'

type UserDropdownProps = {
    className?: string
}

const UserDropdown: FC<UserDropdownProps> = ({ className }) => {
    const { user, logout } = useAuth()
    const { t, locale, setLocale } = useT()
    const languageLabelId = useId()

    if (!user) return null

    const fallbackInitial = user.name.charAt(0).toUpperCase()

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button type='button' variant='ghost' size='bar-icon' aria-label={t.accountMenu} className={className}>
                    <Avatar className='size-6'>
                        <AvatarImage src={user.image ?? undefined} alt='' />
                        <AvatarFallback>{fallbackInitial}</AvatarFallback>
                    </Avatar>
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end' className='w-56'>
                <div className='flex items-center gap-2.5 px-2 py-1.5'>
                    <Avatar className='size-8'>
                        <AvatarImage src={user.image ?? undefined} alt='' />
                        <AvatarFallback>{fallbackInitial}</AvatarFallback>
                    </Avatar>
                    <div className='flex min-w-0 flex-col gap-0.5'>
                        <span className='truncate text-xs leading-normal font-medium'>{user.name}</span>
                        <span className='truncate text-2xs leading-normal text-muted-foreground'>{user.email}</span>
                    </div>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                    <Link href='/mypage'>
                        <UserIcon aria-hidden='true' />
                        {t.myPage}
                    </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                    <Link href='/storage'>
                        <HardDrivesIcon aria-hidden='true' />
                        {t.myStorage}
                    </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuLabel id={languageLabelId}>{t.language}</DropdownMenuLabel>
                <DropdownMenuRadioGroup
                    aria-labelledby={languageLabelId}
                    value={locale}
                    onValueChange={(value) => isValidLocale(value) && setLocale(value)}>
                    {SUPPORTED_LOCALES.map((option) => (
                        <DropdownMenuRadioItem key={option} value={option} lang={LOCALE_HTML_LANG[option]}>
                            {LOCALE_LABELS[option]}
                        </DropdownMenuRadioItem>
                    ))}
                </DropdownMenuRadioGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={logout}>
                    <SignOutIcon aria-hidden='true' />
                    {t.logout}
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    )
}

export { UserDropdown }
