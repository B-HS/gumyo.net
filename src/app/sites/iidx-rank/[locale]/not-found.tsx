import { House } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { getTranslations } from 'next-intl/server'
import { Button } from '@sharpening/core/components/button'
import { Link } from '@shared/i18n/navigation'
import { NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { NotFoundNotice } from '@shared/ui/not-found-notice'

export const generateMetadata = async () => {
    const t = await getTranslations('errors')
    return { title: t('notFoundTitle'), robots: NO_INDEX_ROBOTS }
}

const NotFoundPage = () => {
    const t = useTranslations()

    return (
        <main className='flex min-h-dvh flex-col'>
            <NotFoundNotice title={t('errors.notFoundTitle')} description={t('errors.notFoundDescription')}>
                <Button asChild>
                    <Link href='/'>
                        <House aria-hidden='true' />
                        {t('navigation.home')}
                    </Link>
                </Button>
            </NotFoundNotice>
        </main>
    )
}

export default NotFoundPage
