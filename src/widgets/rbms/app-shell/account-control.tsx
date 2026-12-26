'use client'

import { CircleUserRound, FolderHeart, Link2, Settings, ShieldCheck } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import type { FC } from 'react'
import { toast } from 'sonner'
import { DropdownMenuItem } from '@sharpening/core/components/dropdown-menu'
import { useSessionUser, useSignOut } from '@entities/rbms/auth/auth.query'
import { AccountMenu } from '@features/account-menu/account-menu'
import { useAppSidebar } from '@features/app-shell/use-app-sidebar'
import { LoginCell } from '@features/site-header/login-cell'
import { getPathname, Link, usePathname, useRouter } from '@shared/i18n/navigation'
import { isAdminRole } from '@shared/lib/is-admin-role'
import { createLoginHref } from '@shared/lib/login-path'
import {
    ADMIN_BUILDS_PATH,
    CONNECT_PATH,
    FOLDERS_PATH,
    getPlayerPath,
    LOGIN_PATH,
    PROTECTED_PATHS,
    SETTINGS_PATH,
    SIGNUP_PATH,
} from '@shared/rbms/constants/route'
import { requestLeave } from '@shared/ui/request-leave'

const SIGNED_OUT_PATHS = [LOGIN_PATH, SIGNUP_PATH]

const isWithin = (pathname: string, path: string) => pathname === path || pathname.startsWith(`${path}/`)

export const AccountControl: FC = () => {
    const t = useTranslations('common.shell')
    const locale = useLocale()
    const pathname = usePathname()
    const router = useRouter()
    const { isCollapsed } = useAppSidebar()
    const { user, isPending } = useSessionUser()

    const { mutate: signOut, isPending: isSigningOut } = useSignOut(() => {
        toast.success(t('signedOut'))
        if (PROTECTED_PATHS.some((path) => isWithin(pathname, path))) window.location.assign(getPathname({ href: '/', locale }))
        else router.refresh()
    })

    if (user === null) {
        const loginHref = SIGNED_OUT_PATHS.includes(pathname) ? LOGIN_PATH : createLoginHref(getPathname({ href: pathname, locale }))

        return (
            <LoginCell
                variant='sidebar'
                isCollapsed={isCollapsed}
                isPending={isPending}
                isCurrent={pathname === LOGIN_PATH}
                label={t('signIn')}
                pendingLabel={t('sessionChecking')}
                href={loginHref}
                linkComponent={Link}
            />
        )
    }

    const { name, email, loginId, role } = user
    const links = [
        loginId === null
            ? { href: CONNECT_PATH, label: t('connectAccount'), icon: Link2 }
            : { href: getPlayerPath(loginId), label: t('myPage'), icon: CircleUserRound },
        { href: FOLDERS_PATH, label: t('myFolders'), icon: FolderHeart },
        { href: SETTINGS_PATH, label: t('settings'), icon: Settings },
        ...(isAdminRole(role) ? [{ href: ADMIN_BUILDS_PATH, label: t('buildAdmin'), icon: ShieldCheck }] : []),
    ]

    return (
        <AccountMenu
            variant='sidebar'
            user={{ name, username: loginId, email: email ?? '', avatarUrl: null }}
            labels={{ trigger: `${t('accountMenu')}, {name}`, signOut: t('signOut') }}
            isCollapsed={isCollapsed}
            isSigningOut={isSigningOut}
            onSignOut={() => requestLeave(() => signOut())}>
            {links.map(({ href, label, icon: Icon }) => (
                <DropdownMenuItem key={href} asChild>
                    <Link href={href}>
                        <Icon aria-hidden='true' className='text-muted-foreground' />
                        {label}
                    </Link>
                </DropdownMenuItem>
            ))}
        </AccountMenu>
    )
}
