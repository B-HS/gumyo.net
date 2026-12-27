import { House } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { getTranslations } from 'next-intl/server'
import { Button } from '@sharpening/core/components/button'
import { Link } from '@shared/mail/i18n/navigation'
import { NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { NotFoundNotice } from '@shared/ui/not-found-notice'

export const generateMetadata = async () => {
    const t = await getTranslations('notFound')
    return { title: t('title'), robots: NO_INDEX_ROBOTS }
}

const NotFoundPage = () => {
    const t = useTranslations()

    return (
        <main className='flex min-h-dvh flex-col'>
            <NotFoundNotice title={t('notFound.title')} description={t('notFound.description')}>
                <Button asChild>
                    <Link href='/mail'>
                        <House aria-hidden='true' />
                        {t('ui.goHome')}
                    </Link>
                </Button>
            </NotFoundNotice>
        </main>
    )
}

export default NotFoundPage
