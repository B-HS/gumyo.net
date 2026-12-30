import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { NotFoundFrame } from '@features/app-shell/not-found-frame'
import { Link } from '@shared/i18n/navigation'

export const ReplayNotFound: FC = () => {
    const t = useTranslations('browse.replay')
    const tNotFound = useTranslations('pages.state.notFound')

    return (
        <NotFoundFrame
            pageTitle={t('pageTitle')}
            title={t('notFoundTitle')}
            description={t('notFoundDescription')}
            action={
                <Button asChild variant='outline' size='sm'>
                    <Link href='/'>{tNotFound('home')}</Link>
                </Button>
            }
        />
    )
}
