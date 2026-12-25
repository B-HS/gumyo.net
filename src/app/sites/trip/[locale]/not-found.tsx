import { House, List } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { getTranslations } from 'next-intl/server'
import { Button } from '@sharpening/core/components/button'
import { Link } from '@shared/i18n/navigation'
import { NotFoundNotice } from '@shared/ui/not-found-notice'

export const generateMetadata = async () => {
    const t = await getTranslations('metadata.notFound')
    return { title: t('title') }
}

const NotFoundPage = () => {
    const t = useTranslations('metadata.notFound')

    return (
        <main className='flex flex-1 flex-col'>
            <NotFoundNotice title={t('title')} description={t('description')}>
                <Button asChild>
                    <Link href='/'>
                        <House aria-hidden='true' />
                        {t('goHome')}
                    </Link>
                </Button>
                <Button asChild variant='outline'>
                    <Link href='/trips'>
                        <List aria-hidden='true' />
                        {t('myTrips')}
                    </Link>
                </Button>
            </NotFoundNotice>
        </main>
    )
}

export default NotFoundPage
