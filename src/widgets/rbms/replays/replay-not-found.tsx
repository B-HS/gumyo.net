import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { PageFrame } from '@features/app-shell/page-frame'
import { Link } from '@shared/i18n/navigation'
import { NotFoundNotice } from '@shared/ui/not-found-notice'

export const ReplayNotFound: FC = () => {
    const t = useTranslations('browse.replay')
    const tNotFound = useTranslations('pages.state.notFound')

    return (
        <PageFrame title={t('pageTitle')}>
            <NotFoundNotice headingTag='h2' title={t('notFoundTitle')} description={t('notFoundDescription')}>
                <Button asChild variant='outline' size='sm'>
                    <Link href='/'>{tNotFound('home')}</Link>
                </Button>
            </NotFoundNotice>
        </PageFrame>
    )
}
