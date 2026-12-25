'use client'

import { useRouter } from 'next/navigation'
import type { FC, MouseEvent } from 'react'
import { useViewer } from '@entities/auth/session.query'
import { LoginCell } from '@features/site-header/login-cell'
import { useSitePathname } from '@shared/hooks/use-site-pathname'
import { createLoginHref } from '@shared/lib/login-path'
import { ViewerMenu } from '@widgets/blog/site-header/viewer-menu.client'

const LOGIN_PATH = '/login'
const PRIMARY_BUTTON = 0
const LOGIN_LABEL = '로그인'

const isModifiedClick = (event: MouseEvent<HTMLAnchorElement>) =>
    event.button !== PRIMARY_BUTTON || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey

export const AccountCell: FC = () => {
    const router = useRouter()
    const pathname = useSitePathname()

    const isLoginPage = pathname === LOGIN_PATH
    const href = isLoginPage ? LOGIN_PATH : createLoginHref(pathname)

    const handleLoginClick = (event: MouseEvent<HTMLAnchorElement>) => {
        if (isModifiedClick(event)) return

        event.preventDefault()
        if (isLoginPage) return

        router.push(createLoginHref(`${window.location.pathname}${window.location.search}`))
    }

    const viewer = useViewer()

    if (viewer.status === 'pending') return <LoginCell isPending label={LOGIN_LABEL} href={href} />
    if (viewer.status === 'guest') return <LoginCell label={LOGIN_LABEL} href={href} isCurrent={isLoginPage} onClick={handleLoginClick} />

    return <ViewerMenu user={viewer.user} isAdmin={viewer.status === 'admin'} />
}
