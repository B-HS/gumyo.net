import { Lock } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { getTranslations } from 'next-intl/server'
import { Button } from '@sharpening/core/components/button'
import { PageFrame } from '@features/app-shell/page-frame'
import { Link } from '@shared/i18n/navigation'
import { NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { EmptyState } from '@shared/ui/empty-state'

export const generateMetadata = async () => {
    const t = await getTranslations('profile')
    return { title: t('unavailableTitle'), robots: NO_INDEX_ROBOTS }
}

const ProfileNotFoundPage = () => {
    const t = useTranslations()

    return (
        <PageFrame title={t('profile.pageTitle')}>
            <EmptyState
                icon={<Lock />}
                title={t('profile.unavailableTitle')}
                description={t('profile.unavailableDescription')}
                action={
                    <Button variant='outline' size='sm' asChild>
                        <Link href='/'>{t('navigation.home')}</Link>
                    </Button>
                }
            />
        </PageFrame>
    )
}

export default ProfileNotFoundPage
