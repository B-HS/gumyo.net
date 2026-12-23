import type { FC } from 'react'
import { useTranslations } from 'next-intl'
import { Button } from '@sharpening/core/components/button'
import { PageNotice } from '@features/page-notice/page-notice'
import { Link } from '@shared/i18n/navigation'

const NotFoundPage: FC = () => {
    const t = useTranslations()

    return (
        <PageNotice title={t('errors.notFoundTitle')} description={t('errors.notFoundDescription')}>
            <Button variant='outline' size='sm' asChild>
                <Link href='/'>{t('navigation.home')}</Link>
            </Button>
        </PageNotice>
    )
}

export default NotFoundPage
