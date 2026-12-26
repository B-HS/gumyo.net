import { useTranslations } from 'next-intl'
import { getLocale, getTranslations } from 'next-intl/server'
import { PageFrame } from '@features/app-shell/page-frame'
import { createPageMetadata } from '@shared/lib/seo/create-page-metadata'
import { SIGNUP_PATH } from '@shared/rbms/constants/route'
import { AuthCard } from '@widgets/rbms/auth/auth-card'
import { Signup } from '@widgets/rbms/auth/signup'

export const generateMetadata = async () => {
    const [locale, t] = await Promise.all([getLocale(), getTranslations('pages.route.signup')])

    return createPageMetadata('rbms', { locale, path: SIGNUP_PATH, title: t('title'), description: t('metaDescription') })
}

const SignupPage = () => {
    const t = useTranslations('pages.route.signup')

    return (
        <PageFrame title={t('title')}>
            <AuthCard title={t('title')} description={t('description')}>
                <Signup />
            </AuthCard>
        </PageFrame>
    )
}

export default SignupPage
