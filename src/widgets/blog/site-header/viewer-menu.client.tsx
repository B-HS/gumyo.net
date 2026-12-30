'use client'

import { useQuery } from '@tanstack/react-query'
import { CalendarClock, Check, EyeOff, FileDiff, FilePenLine, Settings } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type FC } from 'react'
import { toast } from 'sonner'
import { Badge } from '@sharpening/core/components/badge'
import { DropdownMenuGroup, DropdownMenuItem, DropdownMenuSeparator } from '@sharpening/core/components/dropdown-menu'
import { cn } from '@sharpening/core/lib/cn'
import { authClient } from '@entities/auth/auth-client'
import type { SessionUser } from '@entities/auth/session.schema'
import { useSignOut } from '@entities/auth/use-sign-out'
import { POST_STATUS_LABEL } from '@entities/post/post-status.constant'
import { adminPostCountsQueryOptions } from '@entities/post/post.client'
import { AccountMenu } from '@features/account-menu/account-menu'
import { ARTICLE_LIST_PATH } from '@shared/blog/constants/article-path'
import { useSitePathname } from '@shared/hooks/use-site-pathname'
import { HUB_VIEWER_QUERY_KEYS } from '@shared/query/hub-viewer-query-keys.constant'
import { CountText } from '@shared/ui/count-text'

const HOME_PATH = '/'
const SETTINGS_PATH = '/settings'
const STATUS_QUERY_KEY = 'status'
const ADMIN_PAGE_PATTERN = /^\/(write$|edit\/|preview\/|settings$)/
const MENU_LABELS = { trigger: '계정 메뉴, {name}', signOut: '로그아웃' }
const SIGN_OUT_FAILED_MESSAGE = '로그아웃하지 못했습니다. 잠시 뒤 다시 시도해 주세요.'

const ADMIN_STATUS_LINKS = [
    { status: 'draft', label: POST_STATUS_LABEL.draft, Icon: FilePenLine },
    { status: 'scheduled', label: POST_STATUS_LABEL.scheduled, Icon: CalendarClock },
    { status: 'revising', label: POST_STATUS_LABEL.revising, Icon: FileDiff },
    { status: 'hidden', label: POST_STATUS_LABEL.hidden, Icon: EyeOff },
] as const

type ViewerMenuProps = { user: SessionUser; isAdmin: boolean }

const readCurrentStatus = () =>
    window.location.pathname === ARTICLE_LIST_PATH ? new URLSearchParams(window.location.search).get(STATUS_QUERY_KEY) : null

export const ViewerMenu: FC<ViewerMenuProps> = ({ user, isAdmin }) => {
    const [currentStatus, setCurrentStatus] = useState<string | null>(null)

    const router = useRouter()
    const pathname = useSitePathname()

    const isSettingsPage = pathname === SETTINGS_PATH

    const handleOpenChange = (isOpen: boolean) => {
        if (isOpen) setCurrentStatus(readCurrentStatus())
    }

    const handleSignedOut = () => {
        if (ADMIN_PAGE_PATTERN.test(pathname)) router.replace(HOME_PATH)
        else router.refresh()
    }

    const { data: adminPostCounts } = useQuery({ ...adminPostCountsQueryOptions(), enabled: isAdmin })
    const { isPending, signOut } = useSignOut({
        client: authClient,
        viewerQueryKeys: HUB_VIEWER_QUERY_KEYS,
        onSignedOut: handleSignedOut,
        onError: () => toast.error(SIGN_OUT_FAILED_MESSAGE),
    })

    return (
        <AccountMenu
            variant='header'
            user={{ name: user.name, email: user.email, avatarUrl: user.image ?? null }}
            labels={MENU_LABELS}
            badge={
                isAdmin ? (
                    <Badge variant='outline' className='font-mono'>
                        ADMIN
                    </Badge>
                ) : null
            }
            isSigningOut={isPending}
            onSignOut={signOut}
            onOpenChange={handleOpenChange}>
            {isAdmin ? (
                <>
                    <DropdownMenuGroup>
                        {ADMIN_STATUS_LINKS.map(({ status, label, Icon }) => {
                            const isCurrent = currentStatus === status

                            return (
                                <DropdownMenuItem key={status} asChild>
                                    <Link href={`${ARTICLE_LIST_PATH}?${STATUS_QUERY_KEY}=${status}`} aria-current={isCurrent ? 'page' : undefined}>
                                        <Icon aria-hidden='true' className='text-muted-foreground' />
                                        <span>{label}</span>
                                        {adminPostCounts ? (
                                            <CountText value={adminPostCounts[status]} unit='편' className='ms-auto' />
                                        ) : (
                                            <span aria-hidden='true' className='ms-auto' />
                                        )}
                                        <Check aria-hidden='true' className={cn(!isCurrent && 'invisible')} />
                                    </Link>
                                </DropdownMenuItem>
                            )
                        })}
                    </DropdownMenuGroup>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild>
                        <Link href={SETTINGS_PATH} aria-current={isSettingsPage ? 'page' : undefined}>
                            <Settings aria-hidden='true' className='text-muted-foreground' />
                            <span>사이트 설정</span>
                            <Check aria-hidden='true' className={cn('ms-auto', !isSettingsPage && 'invisible')} />
                        </Link>
                    </DropdownMenuItem>
                </>
            ) : null}
        </AccountMenu>
    )
}
