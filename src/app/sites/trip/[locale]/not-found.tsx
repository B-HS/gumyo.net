import { useTranslations } from 'next-intl'
import { getTranslations } from 'next-intl/server'
import { Button } from '@sharpening/core/components/button'
import { Link } from '@shared/i18n/navigation'
import { PageNotice } from '@shared/ui/page-notice'

export const generateMetadata = async () => {
    const t = await getTranslations('metadata.notFound')
    return { title: t('title') }
}

const NotFoundPage = () => {
    const t = useTranslations('metadata.notFound')

    return (
        <main className='flex flex-1 flex-col'>
            <PageNotice title={t('title')} description={t('description')}>
                <Button asChild>
                    <Link href='/'>{t('goHome')}</Link>
                </Button>
                <Button asChild variant='outline'>
                    <Link href='/trips'>{t('myTrips')}</Link>
                </Button>
            </PageNotice>
        </main>
    )
}

export default NotFoundPage
