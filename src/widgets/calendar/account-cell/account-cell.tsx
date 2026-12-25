'use client'

import { CalendarDays } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { FC } from 'react'
import { toast } from 'sonner'
import { DropdownMenuItem } from '@sharpening/core/components/dropdown-menu'
import { authClient } from '@entities/auth/auth-client'
import { useViewer } from '@entities/auth/session.query'
import { useSignOut } from '@entities/auth/use-sign-out'
import { AccountMenu } from '@features/account-menu/account-menu'
import { LoginCell } from '@features/site-header/login-cell'
import { CALENDAR_MESSAGES } from '@shared/calendar/messages/ko'
import { useSitePathname } from '@shared/hooks/use-site-pathname'
import { QUERY_KEY } from '@shared/query/query-key'

const LOGIN_PATH = '/login'
const VIEWER_QUERY_KEYS = [QUERY_KEY.HUB_CALENDAR.ALL, QUERY_KEY.AI.ALL]
const { account, login, openCalendar, signOutFailed } = CALENDAR_MESSAGES.header

export const AccountCell: FC = () => {
    const { status, user } = useViewer()
    const router = useRouter()
    const pathname = useSitePathname()
    const { isPending: isSigningOut, signOut } = useSignOut({
        client: authClient,
        viewerQueryKeys: VIEWER_QUERY_KEYS,
        onSignedOut: () => {
            router.replace(LOGIN_PATH)
            router.refresh()
        },
        onError: () => toast.error(signOutFailed),
    })

    if (!user) return <LoginCell label={login} href={LOGIN_PATH} isPending={status === 'pending'} isCurrent={pathname === LOGIN_PATH} />

    return (
        <AccountMenu
            variant='header'
            user={{ name: user.name, email: user.email, avatarUrl: user.image ?? null }}
            labels={account}
            isSigningOut={isSigningOut}
            onSignOut={signOut}>
            <DropdownMenuItem asChild>
                <Link href='/calendar'>
                    <CalendarDays aria-hidden='true' className='text-muted-foreground' />
                    {openCalendar}
                </Link>
            </DropdownMenuItem>
        </AccountMenu>
    )
}
