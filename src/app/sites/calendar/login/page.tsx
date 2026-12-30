import type { FC } from 'react'
import { getHubSession } from '@entities/auth/session.server'
import { getSignInReasonMessage } from '@entities/auth/sign-in-reason'
import { HOME_FEATURES } from '@shared/calendar/constants/marketing'
import { CALENDAR_OG_IMAGE } from '@shared/calendar/constants/og-image'
import { CALENDAR_MESSAGES } from '@shared/calendar/messages/ko'
import { NEXT_PATH_PARAM, resolveNextPath } from '@shared/lib/login-path'
import { createPageMetadata, NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { SiteMain } from '@shared/ui/site-main'
import { SiteHeader } from '@widgets/calendar/site-header/site-header'
import { LOGIN_PROVIDER_PARAM } from '@widgets/login/login-provider-param.constant'
import { SocialLoginPanel } from '@widgets/login/social-login-panel'

type LoginPageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> }

const { title, description } = CALENDAR_MESSAGES.login
const HOME_PATH = '/'
const CALENDAR_PATH = '/calendar'
const LOGIN_PROVIDERS = ['github', 'google'] as const

export const metadata = createPageMetadata('calendar', {
    path: '/login',
    title,
    description,
    image: CALENDAR_OG_IMAGE,
    robots: NO_INDEX_ROBOTS,
})

const LoginPage: FC<LoginPageProps> = async ({ searchParams }) => {
    const [query, session] = await Promise.all([searchParams, getHubSession()])
    const nextPath = resolveNextPath(query[NEXT_PATH_PARAM], { fallback: CALENDAR_PATH })

    return (
        <div className='flex min-h-dvh flex-col'>
            <SiteHeader />
            <SiteMain>
                <SocialLoginPanel
                    locale='ko'
                    user={session ? { name: session.user.name } : null}
                    nextPath={nextPath}
                    backPath={session ? nextPath : HOME_PATH}
                    providers={LOGIN_PROVIDERS}
                    errorMessage={getSignInReasonMessage(query.error, 'ko')}
                    failedProvider={LOGIN_PROVIDERS.find((provider) => provider === query[LOGIN_PROVIDER_PARAM])}
                    description={description}
                    featureTitle={CALENDAR_MESSAGES.marketing.featureTitle}
                    features={HOME_FEATURES}
                />
            </SiteMain>
        </div>
    )
}

export default LoginPage
