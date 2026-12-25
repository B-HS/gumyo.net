import { useTranslations } from 'next-intl'
import { Button } from '@sharpening/core/components/button'
import { PageFrame } from '@features/app-shell/page-frame'
import { Link } from '@shared/i18n/navigation'
import { NotFoundNotice } from '@shared/ui/not-found-notice'

const BoardPostNotFoundPage = () => {
    const t = useTranslations()

    return (
        <PageFrame title={t('navigation.board')}>
            <NotFoundNotice headingTag='h2' title={t('board.postUnavailableTitle')} description={t('board.postUnavailableDescription')}>
                <Button variant='outline' asChild>
                    <Link href='/board'>{t('board.backToList')}</Link>
                </Button>
            </NotFoundNotice>
        </PageFrame>
    )
}

export default BoardPostNotFoundPage
