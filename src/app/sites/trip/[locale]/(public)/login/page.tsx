import { getLocale, getTranslations } from 'next-intl/server'
import type { FC } from 'react'
import { getAuthCapabilities } from '@entities/trip/auth/auth-capabilities'
import { getServerSession } from '@entities/trip/auth/session.server'
import { LOCALES } from '@shared/i18n/locale'
import { getPathname, Link, redirect } from '@shared/i18n/navigation'
import { resolveNextPath } from '@shared/lib/login-path'
import { createPageMetadata, NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { HOME_PATH, LOGIN_PATH, SIGNUP_PATH } from '@shared/trip/constants/route'
import { getEnv } from '@shared/trip/server/env'
import { AuthLayout } from '@widgets/trip/auth/auth-layout'
import { LoginWidget } from '@widgets/trip/auth/login-widget'

const LOGIN_PATHS = LOCALES.map((locale) => getPathname({ href: LOGIN_PATH, locale }))

export const generateMetadata = async () => {
    const t = await getTranslations('metadata.login')
    return createPageMetadata('trip', {
        locale: await getLocale(),
        path: LOGIN_PATH,
        title: t('title'),
        description: t('description'),
        robots: NO_INDEX_ROBOTS,
    })
}

const LoginPage: FC<PageProps<'/sites/trip/[locale]/login'>> = async ({ searchParams }) => {
    const [locale, session] = await Promise.all([getLocale(), getServerSession()])
    if (session) redirect({ href: HOME_PATH, locale })

    const [t, { next, error }] = await Promise.all([getTranslations('auth.login'), searchParams])

    return (
        <AuthLayout
            title={t('cardTitle')}
            description={t('cardDescription')}
            footer={
                <>
                    {t('footerText')} <Link href={SIGNUP_PATH}>{t('signupLink')}</Link>
                </>
            }>
            <LoginWidget
                nextPath={resolveNextPath(next, { fallback: getPathname({ href: HOME_PATH, locale }), loginPaths: LOGIN_PATHS })}
                socialErrorCode={typeof error === 'string' ? error : null}
                socialProviders={getAuthCapabilities(getEnv()).socialProviders}
            />
        </AuthLayout>
    )
}

export default LoginPage
