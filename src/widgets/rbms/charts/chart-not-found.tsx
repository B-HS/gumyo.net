import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { PageFrame } from '@features/app-shell/page-frame'
import { Link } from '@shared/i18n/navigation'
import { SEARCH_PATH } from '@shared/rbms/constants/route'
import { NotFoundNotice } from '@shared/ui/not-found-notice'

export const ChartNotFound: FC = () => {
    const t = useTranslations('browse.chart')

    return (
        <PageFrame title={t('pageTitle')}>
            <NotFoundNotice headingTag='h2' title={t('notFoundTitle')} description={t('notFoundDescription')}>
                <Button asChild variant='outline' size='sm'>
                    <Link href={SEARCH_PATH}>{t('notFoundAction')}</Link>
                </Button>
            </NotFoundNotice>
        </PageFrame>
    )
}
