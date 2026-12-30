import { useTranslations } from 'next-intl'
import { getTranslations } from 'next-intl/server'
import { Button } from '@sharpening/core/components/button'
import { NotFoundFrame } from '@features/app-shell/not-found-frame'
import { Link } from '@shared/i18n/navigation'
import { NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'

export const generateMetadata = async () => {
    const t = await getTranslations('board')
    return { title: t('postUnavailableTitle'), robots: NO_INDEX_ROBOTS }
}

const BoardPostNotFoundPage = () => {
    const t = useTranslations()

    return (
        <NotFoundFrame
            pageTitle={t('navigation.board')}
            title={t('board.postUnavailableTitle')}
            description={t('board.postUnavailableDescription')}
            action={
                <Button variant='outline' asChild>
                    <Link href='/board'>{t('board.backToList')}</Link>
                </Button>
            }
        />
    )
}

export default BoardPostNotFoundPage
