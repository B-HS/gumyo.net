import { getLocale, getTranslations } from 'next-intl/server'
import type { FC } from 'react'
import { Link } from '@shared/i18n/navigation'
import { createPageMetadata, NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { LOGIN_PATH, VERIFY_EMAIL_PATH } from '@shared/trip/constants/route'
import { AuthLayout } from '@widgets/trip/auth/auth-layout'
import { VerifyEmailWidget } from '@widgets/trip/auth/verify-email-widget'

type VerifyEmailPageProps = PageProps<'/sites/trip/[locale]/verify-email'>

export const generateMetadata = async () => {
    const t = await getTranslations('verification')
    return createPageMetadata('trip', { locale: await getLocale(), path: VERIFY_EMAIL_PATH, title: t('title'), robots: NO_INDEX_ROBOTS })
}

const getStateKey = ({ error, verified, sent }: Awaited<VerifyEmailPageProps['searchParams']>) => {
    if (error) return 'invalid'
    if (verified) return 'success'
    return sent ? 'checkInbox' : 'neutral'
}

const VerifyEmailPage: FC<VerifyEmailPageProps> = async ({ searchParams }) => {
    const [t, query] = await Promise.all([getTranslations('verification'), searchParams])

    return (
        <AuthLayout title={t('title')} description={t(getStateKey(query))} footer={<Link href={LOGIN_PATH}>{t('login')}</Link>}>
            <VerifyEmailWidget />
        </AuthLayout>
    )
}

export default VerifyEmailPage
