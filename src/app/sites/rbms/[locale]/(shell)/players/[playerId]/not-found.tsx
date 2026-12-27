import { useTranslations } from 'next-intl'
import { getTranslations } from 'next-intl/server'
import { Button } from '@sharpening/core/components/button'
import { PageFrame } from '@features/app-shell/page-frame'
import { Link } from '@shared/i18n/navigation'
import { NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { NotFoundNotice } from '@shared/ui/not-found-notice'

export const generateMetadata = async () => {
    const t = await getTranslations('browse.player.detail')
    return { title: t('notFoundTitle'), robots: NO_INDEX_ROBOTS }
}

const PlayerNotFoundPage = () => {
    const t = useTranslations('browse.player')

    return (
        <PageFrame title={t('detail.pageTitle')}>
            <NotFoundNotice headingTag='h2' title={t('detail.notFoundTitle')} description={t('detail.notFoundDescription')}>
                <Button asChild>
                    <Link href='/leaderboards'>{t('detail.notFoundAction')}</Link>
                </Button>
            </NotFoundNotice>
        </PageFrame>
    )
}

export default PlayerNotFoundPage
