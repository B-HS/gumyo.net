import { getLocale, getTranslations } from 'next-intl/server'
import type { FC } from 'react'
import { PageFrame } from '@features/app-shell/page-frame'
import { LOCALES } from '@shared/i18n/locale'
import { getPathname } from '@shared/i18n/navigation'
import { resolveNextPath } from '@shared/lib/login-path'
import { readFirstParam } from '@shared/lib/search-params'
import { createPageMetadata } from '@shared/lib/seo/create-page-metadata'
import { HOME_PATH, LOGIN_PATH, SIGNUP_PATH } from '@shared/rbms/constants/route'
import { AuthCard } from '@widgets/rbms/auth/auth-card'
import { Login } from '@widgets/rbms/auth/login'

const SIGNED_OUT_PATHS = LOCALES.flatMap((locale) => [LOGIN_PATH, SIGNUP_PATH].map((href) => getPathname({ href, locale })))

export const generateMetadata = async () => {
    const [locale, t] = await Promise.all([getLocale(), getTranslations('pages.route.login')])

    return createPageMetadata('rbms', { locale, path: LOGIN_PATH, title: t('title'), description: t('metaDescription') })
}

const LoginPage: FC<PageProps<'/sites/rbms/[locale]/login'>> = async ({ searchParams }) => {
    const [locale, t, { next, error }] = await Promise.all([getLocale(), getTranslations('pages.route.login'), searchParams])
    const nextPath = resolveNextPath(next, { fallback: getPathname({ href: HOME_PATH, locale }), loginPaths: SIGNED_OUT_PATHS })

    return (
        <PageFrame title={t('title')}>
            <AuthCard title={t('title')} description={t('description')}>
                <Login nextPath={nextPath} returnedErrorCode={readFirstParam(error) ?? null} />
            </AuthCard>
        </PageFrame>
    )
}

export default LoginPage
