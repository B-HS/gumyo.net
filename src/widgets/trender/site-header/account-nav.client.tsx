'use client'

import { Bookmark } from 'lucide-react'
import { useRouter, useSearchParams } from 'next/navigation'
import type { FC, PropsWithChildren } from 'react'
import { toast } from 'sonner'
import { authClient } from '@entities/auth/auth-client'
import { useViewer } from '@entities/auth/session.query'
import { useSignOut } from '@entities/auth/use-sign-out'
import { AccountMenu } from '@features/account-menu/account-menu'
import { LoginCell } from '@features/site-header/login-cell'
import { useSitePathname } from '@shared/hooks/use-site-pathname'
import { createLoginHref } from '@shared/lib/login-path'
import { mergeSearch } from '@shared/lib/search-params'
import { QUERY_KEY } from '@shared/query/query-key'
import { BAR_CELL_STATE_CLASS } from '@shared/ui/bar-cell-class.constant'
import { BarIconButton } from '@shared/ui/bar-icon-button'

const LOGIN_PATH = '/login'
const BOOKMARKS_PATH = '/bookmarks'
const VIEWER_QUERY_KEYS = [QUERY_KEY.VIEWER.ALL]
const ACCOUNT_LABELS = { trigger: '계정 메뉴, {name}', signOut: '로그아웃' }

/** Header cells that depend on who is looking. `children` goes between the bookmarks and the account. */
export const AccountNav: FC<PropsWithChildren> = ({ children }) => {
    const { status, user } = useViewer()
    const router = useRouter()
    const pathname = useSitePathname()
    const searchParams = useSearchParams()
    const { isPending: isSigningOut, signOut } = useSignOut({
        client: authClient,
        viewerQueryKeys: VIEWER_QUERY_KEYS,
        onSignedOut: () => router.refresh(),
        onError: () => toast.error('로그아웃하지 못했습니다'),
    })

    const currentPath = `${pathname}${mergeSearch(searchParams.toString(), {})}`
    const isLoginPage = pathname === LOGIN_PATH
    const isBookmarksPage = pathname === BOOKMARKS_PATH

    if (!user)
        return (
            <>
                {children}
                <LoginCell
                    label='로그인'
                    href={isLoginPage ? currentPath : createLoginHref(currentPath)}
                    isPending={status === 'pending'}
                    isCurrent={isLoginPage}
                />
            </>
        )

    return (
        <>
            <BarIconButton
                label='북마크'
                href={BOOKMARKS_PATH}
                isWide
                aria-current={isBookmarksPage ? 'page' : undefined}
                className={isBookmarksPage ? BAR_CELL_STATE_CLASS.CURRENT : undefined}>
                <Bookmark aria-hidden='true' />
            </BarIconButton>
            {children}
            <AccountMenu
                variant='header'
                user={{ name: user.name, email: user.email, avatarUrl: user.image ?? null }}
                labels={ACCOUNT_LABELS}
                isSigningOut={isSigningOut}
                onSignOut={signOut}
            />
        </>
    )
}
