import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { NotFoundFrame } from '@features/app-shell/not-found-frame'
import { Link } from '@shared/i18n/navigation'
import { SEARCH_PATH } from '@shared/rbms/constants/route'

export const ChartNotFound: FC = () => {
    const t = useTranslations('browse.chart')

    return (
        <NotFoundFrame
            pageTitle={t('pageTitle')}
            title={t('notFoundTitle')}
            description={t('notFoundDescription')}
            action={
                <Button asChild variant='outline' size='sm'>
                    <Link href={SEARCH_PATH}>{t('notFoundAction')}</Link>
                </Button>
            }
        />
    )
}
