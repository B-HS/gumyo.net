import { getLocale, getTranslations } from 'next-intl/server'
import { redirect } from 'next/navigation'
import type { FC } from 'react'
import { readHubSession } from '@entities/auth/session.server'
import { getServerSession, redirectBannedToLogin, redirectToLogin } from '@entities/trip/auth/session.server'
import { WELCOME_PATHS } from '@entities/trip/auth/welcome-path'
import { acceptInvites } from '@entities/trip/trip/trip.server'
import { getPathname, Link } from '@shared/i18n/navigation'
import { resolveNextPath } from '@shared/lib/login-path'
import { createPageMetadata, NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { HOME_PATH, WELCOME_PATH } from '@shared/trip/constants/route'
import { AuthLayout } from '@widgets/trip/auth/auth-layout'
import { ConsentWidget } from '@widgets/trip/auth/consent-widget'
import { WelcomeWidget } from '@widgets/trip/auth/welcome-widget'

export const generateMetadata = async () => {
    const t = await getTranslations('metadata.welcome')
    return createPageMetadata('trip', {
        locale: await getLocale(),
        path: WELCOME_PATH,
        title: t('title'),
        description: t('description'),
        robots: NO_INDEX_ROBOTS,
    })
}

const WelcomePage: FC<PageProps<'/sites/trip/[locale]/welcome'>> = async ({ searchParams }) => {
    const [locale, session, { next }] = await Promise.all([getLocale(), getServerSession(), searchParams])
    if (session === null) return (await readHubSession()) === null ? redirectToLogin() : redirectBannedToLogin()

    const nextPath = resolveNextPath(next, { fallback: getPathname({ href: HOME_PATH, locale }), loginPaths: WELCOME_PATHS })
    const { hasAgreed, hasProfile } = session.user
    if (hasProfile && hasAgreed) {
        await acceptInvites()
        redirect(nextPath)
    }

    const t = await getTranslations(hasProfile ? 'auth.consent' : 'auth.welcome')
    const Widget = hasProfile ? ConsentWidget : WelcomeWidget

    return (
        <AuthLayout
            title={t('cardTitle')}
            description={t('cardDescription')}
            footer={
                <>
                    {t('footerText')} <Link href={HOME_PATH}>{t('homeLink')}</Link>
                </>
            }>
            <Widget nextPath={nextPath} />
        </AuthLayout>
    )
}

export default WelcomePage
