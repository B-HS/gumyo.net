import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Link } from '@shared/i18n/navigation'
import { LOGIN_PATH } from '@shared/trip/constants/route'

export const IntroActions: FC = () => {
    const t = useTranslations('common.actions')

    return (
        <>
            <Button asChild size='lg'>
                <Link href={LOGIN_PATH}>{t('start')}</Link>
            </Button>
            <Button asChild size='lg' variant='outline'>
                <Link href={LOGIN_PATH}>{t('login')}</Link>
            </Button>
        </>
    )
}
