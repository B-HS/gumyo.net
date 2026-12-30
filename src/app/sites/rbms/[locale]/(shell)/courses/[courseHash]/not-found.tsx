import { useTranslations } from 'next-intl'
import { getTranslations } from 'next-intl/server'
import { Button } from '@sharpening/core/components/button'
import { NotFoundFrame } from '@features/app-shell/not-found-frame'
import { Link } from '@shared/i18n/navigation'
import { NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'

export const generateMetadata = async () => {
    const t = await getTranslations('browse.course.detail')
    return { title: t('notFoundTitle'), robots: NO_INDEX_ROBOTS }
}

const CourseNotFoundPage = () => {
    const t = useTranslations('browse.course')

    return (
        <NotFoundFrame
            pageTitle={t('pageTitle')}
            title={t('detail.notFoundTitle')}
            description={t('detail.notFoundDescription')}
            action={
                <Button asChild>
                    <Link href='/tables'>{t('detail.notFoundAction')}</Link>
                </Button>
            }
        />
    )
}

export default CourseNotFoundPage
