import { House } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { getTranslations } from 'next-intl/server'
import { Button } from '@sharpening/core/components/button'
import { Link } from '@shared/i18n/navigation'
import { NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { NotFoundNotice } from '@shared/ui/not-found-notice'

export const generateMetadata = async () => {
    const t = await getTranslations('pages.route.notFound')
    return { title: t('title'), robots: NO_INDEX_ROBOTS }
}

const NotFoundPage = () => {
    const t = useTranslations('pages.state.notFound')

    return (
        <main className='flex min-h-dvh flex-col'>
            <NotFoundNotice title={t('title')} description={t('description')}>
                <Button asChild>
                    <Link href='/'>
                        <House aria-hidden='true' />
                        {t('home')}
                    </Link>
                </Button>
            </NotFoundNotice>
        </main>
    )
}

export default NotFoundPage
