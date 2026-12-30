import type { Metadata } from 'next'
import type { FC } from 'react'
import { GoToTopRail } from '@sharpening/core/components/go-to-top'
import { getHubSession } from '@entities/auth/session.server'
import { getSignInReasonMessage } from '@entities/auth/sign-in-reason'
import { getHomeStats } from '@entities/blog/home-stats'
import { getPostList } from '@entities/post/post'
import { getSiteSettings } from '@entities/site-settings/site-settings'
import { HOME_PATH } from '@features/blog/seo/seo.constant'
import { NEXT_PATH_PARAM, resolveNextPath } from '@shared/lib/login-path'
import { NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { SiteMain } from '@shared/ui/site-main'
import { LOGIN_RECENT_LIMIT } from '@widgets/blog/login/login-recent-reveal.constant'
import { LoginScreen } from '@widgets/blog/login/login-screen'

type LoginPageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> }

export const metadata: Metadata = { title: '로그인', robots: NO_INDEX_ROBOTS }

const LoginPage: FC<LoginPageProps> = async ({ searchParams }) => {
    const [query, session, { profile }, stats, recent] = await Promise.all([
        searchParams,
        getHubSession(),
        getSiteSettings(),
        getHomeStats(),
        getPostList({ limit: LOGIN_RECENT_LIMIT }),
    ])

    return (
        <>
            <SiteMain>
                <LoginScreen
                    user={session ? { name: session.user.name } : null}
                    nextPath={resolveNextPath(query[NEXT_PATH_PARAM], { fallback: HOME_PATH })}
                    errorMessage={getSignInReasonMessage(query.error, 'ko')}
                    tagline={profile.tagline}
                    stats={stats}
                    recentPosts={recent.data}
                />
            </SiteMain>
            <GoToTopRail />
        </>
    )
}

export default LoginPage
