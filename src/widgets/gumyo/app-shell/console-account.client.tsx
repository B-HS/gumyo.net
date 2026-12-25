'use client'

import { ArrowLeftRight, FileText } from 'lucide-react'
import Link from 'next/link'
import type { FC } from 'react'
import { toast } from 'sonner'
import { DropdownMenuItem } from '@sharpening/core/components/dropdown-menu'
import { authClient } from '@entities/auth/auth-client'
import type { SessionUser } from '@entities/auth/session.schema'
import { useSignOut } from '@entities/auth/use-sign-out'
import { AccountMenu } from '@features/account-menu/account-menu'
import { useAppSidebar } from '@features/app-shell/use-app-sidebar'
import { UserRoleBadges } from '@features/gumyo/user-role/user-role-badges'
import { CONSOLE_SECTIONS, type ConsoleSection, POLICY_PATH } from '@shared/gumyo/constants/site'
import { QUERY_KEY } from '@shared/query/query-key'
import { requestLeave } from '@shared/ui/request-leave'

type ConsoleAccountProps = { section: ConsoleSection; user: SessionUser; canSwitchSection: boolean }

const VIEWER_QUERY_KEYS = [QUERY_KEY.VIEWER.ALL, QUERY_KEY.HUB_CALENDAR.ALL, QUERY_KEY.AI.ALL, QUERY_KEY.DRIVE.ALL]
const OTHER_SECTION = { admin: CONSOLE_SECTIONS.manage, manage: CONSOLE_SECTIONS.admin } as const

export const ConsoleAccount: FC<ConsoleAccountProps> = ({ section, user, canSwitchSection }) => {
    const { isCollapsed } = useAppSidebar()

    const { isPending, signOut } = useSignOut({
        client: authClient,
        viewerQueryKeys: VIEWER_QUERY_KEYS,
        onSignedOut: () => window.location.assign(CONSOLE_SECTIONS[section].loginPath),
        onError: () => toast.error('로그아웃하지 못했습니다.', { description: '잠시 뒤 다시 시도하세요.' }),
    })

    const { name, email, image, role } = user
    const otherSection = OTHER_SECTION[section]

    return (
        <AccountMenu
            variant='sidebar'
            user={{ name: name.trim() === '' ? email : name, email, avatarUrl: image ?? null }}
            labels={{ trigger: '계정 메뉴, {name}', signOut: '로그아웃' }}
            badge={<UserRoleBadges role={role} />}
            isCollapsed={isCollapsed}
            isSigningOut={isPending}
            onSignOut={() => requestLeave(signOut)}>
            {canSwitchSection ? (
                <DropdownMenuItem asChild>
                    <Link href={otherSection.rootPath}>
                        <ArrowLeftRight aria-hidden='true' className='text-muted-foreground' />
                        {otherSection.name}
                    </Link>
                </DropdownMenuItem>
            ) : null}
            <DropdownMenuItem asChild>
                <Link href={POLICY_PATH}>
                    <FileText aria-hidden='true' className='text-muted-foreground' />
                    개인정보처리방침과 이용약관
                </Link>
            </DropdownMenuItem>
        </AccountMenu>
    )
}
