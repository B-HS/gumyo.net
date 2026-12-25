import { getLocale, getTranslations } from 'next-intl/server'
import { getAuthCapabilities } from '@entities/trip/auth/auth-capabilities'
import { getServerSession } from '@entities/trip/auth/session.server'
import { createPageMetadata } from '@shared/lib/seo/create-page-metadata'
import { HOME_PATH } from '@shared/trip/constants/route'
import { getEnv } from '@shared/trip/server/env'
import { CommunityHome } from '@widgets/trip/community/community-home'
import { IntroCommunitySections } from '@widgets/trip/intro/intro-community-sections'
import { IntroWidget } from '@widgets/trip/intro/intro-widget'

export const generateMetadata = async () => {
    const t = await getTranslations('metadata.home')
    return createPageMetadata('trip', { locale: await getLocale(), path: HOME_PATH, title: t('title'), description: t('description') })
}

const HomePage = async () => {
    const session = await getServerSession()
    if (session) return <CommunityHome viewerId={session.user.id} />

    return (
        <>
            <IntroWidget isEmailVerificationRequired={getAuthCapabilities(getEnv()).emailVerification} />
            <IntroCommunitySections />
        </>
    )
}

export default HomePage
