import { useTranslations } from 'next-intl'
import { getTranslations } from 'next-intl/server'
import { PageFrame } from '@features/app-shell/page-frame'
import { Link } from '@shared/i18n/navigation'
import { NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { HomeButton } from '@shared/ui/home-button'
import { NotFoundNotice } from '@shared/ui/not-found-notice'

export const generateMetadata = async () => {
    const t = await getTranslations('pages.state.notFound')
    return { title: t('title'), robots: NO_INDEX_ROBOTS }
}

const AiPlayNotFoundPage = () => {
    const t = useTranslations()

    return (
        <PageFrame title={t('ai.playDetail.title')} titleTag='p'>
            <NotFoundNotice title={t('pages.state.notFound.title')} description={t('pages.state.notFound.description')}>
                <HomeButton label={t('pages.state.notFound.home')} linkComponent={Link} />
            </NotFoundNotice>
        </PageFrame>
    )
}

export default AiPlayNotFoundPage
