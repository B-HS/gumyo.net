import { getLocale, getTranslations } from 'next-intl/server'
import { getServerSession } from '@entities/trip/auth/session.server'
import { Link, redirect } from '@shared/i18n/navigation'
import { createPageMetadata, NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { HOME_PATH, LOGIN_PATH, SIGNUP_PATH } from '@shared/trip/constants/route'
import { AuthLayout } from '@widgets/trip/auth/auth-layout'
import { SignupWidget } from '@widgets/trip/auth/signup-widget'

export const generateMetadata = async () => {
    const t = await getTranslations('metadata.signup')
    return createPageMetadata('trip', {
        locale: await getLocale(),
        path: SIGNUP_PATH,
        title: t('title'),
        description: t('description'),
        robots: NO_INDEX_ROBOTS,
    })
}

const SignupPage = async () => {
    const [locale, session] = await Promise.all([getLocale(), getServerSession()])
    if (session) redirect({ href: HOME_PATH, locale })

    const t = await getTranslations('auth.signup')

    return (
        <AuthLayout
            title={t('cardTitle')}
            description={t('cardDescription')}
            footer={
                <>
                    {t('footerText')} <Link href={LOGIN_PATH}>{t('loginLink')}</Link>
                </>
            }>
            <SignupWidget />
        </AuthLayout>
    )
}

export default SignupPage
