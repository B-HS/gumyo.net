import { getLocale, getTranslations } from 'next-intl/server'
import { redirect as redirectToPath } from 'next/navigation'
import type { FC } from 'react'
import { getServerSession } from '@entities/trip/auth/session.server'
import { createWelcomePath } from '@entities/trip/auth/welcome-path'
import { LOCALES } from '@shared/i18n/locale'
import { getPathname, redirect } from '@shared/i18n/navigation'
import { resolveNextPath } from '@shared/lib/login-path'
import { readFirstParam } from '@shared/lib/search-params'
import { createPageMetadata, NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { HOME_PATH, LOGIN_PATH } from '@shared/trip/constants/route'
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
    const [locale, session, { next, error }] = await Promise.all([getLocale(), getServerSession(), searchParams])
    if (session?.user.hasProfile) redirect({ href: HOME_PATH, locale })

    const nextPath = resolveNextPath(next, { fallback: getPathname({ href: HOME_PATH, locale }), loginPaths: LOGIN_PATHS })
    const welcomePath = createWelcomePath(nextPath, locale)
    if (session) redirectToPath(welcomePath)

    const t = await getTranslations('auth.login')

    return (
        <AuthLayout title={t('cardTitle')} description={t('cardDescription')} footer={t('footerText')}>
            <LoginWidget nextPath={welcomePath} returnedErrorCode={readFirstParam(error) ?? null} />
        </AuthLayout>
    )
}

export default LoginPage
