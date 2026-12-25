'use client'

import { Bot, Flag, House, KeyRound, Settings, User } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useContext } from 'react'
import { toast } from 'sonner'
import { DropdownMenuCheckboxItem, DropdownMenuItem } from '@sharpening/core/components/dropdown-menu'
import { authClient } from '@entities/auth/auth-client'
import { useSignOut } from '@entities/auth/use-sign-out'
import { AccountMenu } from '@features/account-menu/account-menu'
import { AppSidebarContext } from '@features/app-shell/use-app-sidebar'
import { Link, useRouter } from '@shared/i18n/navigation'
import { isAdminRole } from '@shared/lib/is-admin-role'
import {
    ADMIN_REPORTS_PATH,
    AI_SETTINGS_PATH,
    DEVELOPER_API_SETTINGS_PATH,
    HOME_PATH,
    LOGIN_PATH,
    PROFILE_SETTINGS_PATH,
} from '@shared/trip/constants/route'
import { setMotionPreference, useReducedMotionPreference } from '@shared/trip/hooks/use-motion-preference'
import { TRIP_QUERY_KEY } from '@shared/trip/query/query-key'
import { requestLeave } from '@shared/ui/request-leave'

export type TripAccountUser = { name: string; email: string; username?: string | null; image?: string | null; role?: string | null }

type TripAccountMenuProps = { user: TripAccountUser; isAiEnabled?: boolean }

const VIEWER_QUERY_KEYS = Object.values(TRIP_QUERY_KEY).map(({ ALL }) => ALL)

/**
 * Account menu of the sidebar, or of the public header when it is outside `AppShell`. The profile link needs `username`.
 */
export const TripAccountMenu: FC<TripAccountMenuProps> = ({ user, isAiEnabled = false }) => {
    const t = useTranslations()
    const router = useRouter()
    const sidebar = useContext(AppSidebarContext)
    const isMotionReduced = useReducedMotionPreference()

    const handleSignedOut = () => {
        router.push(LOGIN_PATH)
        router.refresh()
    }

    const { isPending, signOut } = useSignOut({
        client: authClient,
        viewerQueryKeys: VIEWER_QUERY_KEYS,
        onSignedOut: handleSignedOut,
        onError: () => toast.error(t('common.userMenu.signOutFailed')),
    })

    const { name, email, username, image, role } = user
    const links = [
        { href: HOME_PATH, label: t('common.actions.home'), icon: House, isVisible: true },
        { href: `/u/${username}`, label: t('common.userMenu.profile'), icon: User, isVisible: Boolean(username) },
        { href: PROFILE_SETTINGS_PATH, label: t('common.userMenu.profileSettings'), icon: Settings, isVisible: true },
        { href: AI_SETTINGS_PATH, label: t('common.userMenu.aiSettings'), icon: Bot, isVisible: isAiEnabled },
        { href: DEVELOPER_API_SETTINGS_PATH, label: t('common.userMenu.apiSettings'), icon: KeyRound, isVisible: true },
        { href: ADMIN_REPORTS_PATH, label: t('community.admin.title'), icon: Flag, isVisible: isAdminRole(role) },
    ].filter(({ isVisible }) => isVisible)

    return (
        <AccountMenu
            variant={sidebar ? 'sidebar' : 'header'}
            user={{ name, email, username, avatarUrl: image ?? null }}
            labels={{ trigger: `${t('common.userMenu.accountMenu')}, {name}`, signOut: t('common.userMenu.signOut') }}
            isCollapsed={sidebar?.isCollapsed}
            isSigningOut={isPending}
            onSignOut={() => requestLeave(signOut)}>
            {links.map(({ href, label, icon: Icon }) => (
                <DropdownMenuItem key={href} asChild>
                    <Link href={href}>
                        <Icon aria-hidden='true' className='text-muted-foreground' />
                        {label}
                    </Link>
                </DropdownMenuItem>
            ))}
            <DropdownMenuCheckboxItem
                checked={isMotionReduced}
                onCheckedChange={(isReduced) => setMotionPreference(isReduced ? 'reduced' : 'full')}
                onSelect={(event) => event.preventDefault()}>
                {t('common.userMenu.reduceMotion')}
            </DropdownMenuCheckboxItem>
        </AccountMenu>
    )
}
