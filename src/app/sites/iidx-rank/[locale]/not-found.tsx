import { useTranslations } from 'next-intl'
import { getTranslations } from 'next-intl/server'
import { Button } from '@sharpening/core/components/button'
import { Link } from '@shared/i18n/navigation'
import { PageNotice } from '@shared/ui/page-notice'

export const generateMetadata = async () => {
    const t = await getTranslations('errors')
    return { title: t('notFoundTitle') }
}

const NotFoundPage = () => {
    const t = useTranslations()

    return (
        <main className='flex min-h-dvh flex-col'>
            <PageNotice title={t('errors.notFoundTitle')} description={t('errors.notFoundDescription')}>
                <Button asChild>
                    <Link href='/'>{t('navigation.home')}</Link>
                </Button>
            </PageNotice>
        </main>
    )
}

export default NotFoundPage
