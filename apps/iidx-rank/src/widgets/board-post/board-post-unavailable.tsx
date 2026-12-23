import type { FC } from 'react'
import { useTranslations } from 'next-intl'
import { Button } from '@sharpening/core/components/button'
import { Empty } from '@sharpening/core/components/empty'
import { Link } from '@shared/i18n/navigation'

export const BoardPostUnavailable: FC = () => {
    const t = useTranslations('board')

    return (
        <Empty
            className='min-h-64 flex-1 bg-transparent'
            title={t('postUnavailableTitle')}
            description={t('postUnavailableDescription')}
            action={
                <Button variant='outline' size='sm' asChild>
                    <Link href='/board'>{t('backToList')}</Link>
                </Button>
            }
        />
    )
}
