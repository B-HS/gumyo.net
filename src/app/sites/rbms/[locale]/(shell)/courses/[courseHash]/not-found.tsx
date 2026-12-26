import { useTranslations } from 'next-intl'
import { Button } from '@sharpening/core/components/button'
import { PageFrame } from '@features/app-shell/page-frame'
import { Link } from '@shared/i18n/navigation'
import { NotFoundNotice } from '@shared/ui/not-found-notice'

const CourseNotFoundPage = () => {
    const t = useTranslations('browse.course')

    return (
        <PageFrame title={t('pageTitle')}>
            <NotFoundNotice headingTag='h2' title={t('detail.notFoundTitle')} description={t('detail.notFoundDescription')}>
                <Button asChild>
                    <Link href='/tables'>{t('detail.notFoundAction')}</Link>
                </Button>
            </NotFoundNotice>
        </PageFrame>
    )
}

export default CourseNotFoundPage
