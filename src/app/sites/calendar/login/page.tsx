import type { FC } from 'react'
import { getSocialAuthErrorKey } from '@entities/auth/auth-error'
import { getHubSession } from '@entities/auth/session.server'
import { HOME_FEATURES } from '@shared/calendar/constants/marketing'
import { CALENDAR_OG_IMAGE } from '@shared/calendar/constants/og-image'
import { CALENDAR_MESSAGES } from '@shared/calendar/messages/ko'
import { NEXT_PATH_PARAM, resolveNextPath } from '@shared/lib/login-path'
import { readFirstParam } from '@shared/lib/search-params'
import { createPageMetadata, NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { SiteMain } from '@shared/ui/site-main'
import { SiteHeader } from '@widgets/calendar/site-header/site-header'
import { LOGIN_PROVIDER_PARAM } from '@widgets/login/login-provider-param.constant'
import { SocialLoginPanel } from '@widgets/login/social-login-panel'

type LoginPageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> }

const { errors, panel } = CALENDAR_MESSAGES.login
const HOME_PATH = '/'
const CALENDAR_PATH = '/calendar'
const LOGIN_PROVIDERS = ['github', 'google'] as const
const ERROR_MESSAGE = {
    'auth.errors.SOCIAL_ACCOUNT_NOT_LINKED': errors.accountNotLinked,
    'auth.errors.SOCIAL_CANCELLED': errors.cancelled,
    'auth.errors.SOCIAL_EMAIL_MISSING': errors.emailMissing,
    'auth.errors.SOCIAL_ERROR': errors.failed,
} as const satisfies Record<ReturnType<typeof getSocialAuthErrorKey>, string>

export const metadata = createPageMetadata('calendar', {
    path: '/login',
    title: panel.title,
    description: panel.description,
    image: CALENDAR_OG_IMAGE,
    robots: NO_INDEX_ROBOTS,
})

const LoginPage: FC<LoginPageProps> = async ({ searchParams }) => {
    const [query, session] = await Promise.all([searchParams, getHubSession()])
    const nextPath = resolveNextPath(query[NEXT_PATH_PARAM], { fallback: CALENDAR_PATH })
    const errorCode = readFirstParam(query.error)

    return (
        <div className='flex min-h-dvh flex-col'>
            <SiteHeader />
            <SiteMain>
                <SocialLoginPanel
                    user={session ? { name: session.user.name } : null}
                    nextPath={nextPath}
                    backPath={session ? nextPath : HOME_PATH}
                    providers={LOGIN_PROVIDERS}
                    errorMessage={errorCode ? ERROR_MESSAGE[getSocialAuthErrorKey(errorCode)] : null}
                    failedProvider={LOGIN_PROVIDERS.find((provider) => provider === query[LOGIN_PROVIDER_PARAM])}
                    labels={panel}
                    featureTitle={CALENDAR_MESSAGES.marketing.featureTitle}
                    features={HOME_FEATURES}
                />
            </SiteMain>
        </div>
    )
}

export default LoginPage
