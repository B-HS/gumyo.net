'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Link } from '@shared/i18n/navigation'
import { CONNECT_PATH } from '@shared/rbms/constants/route'
import { EmptyState } from '@shared/ui/empty-state'

/** Stands for the data of the game account while somebody who came from GitHub or Google has none. */
export const GameAccountNotice: FC = () => {
    const t = useTranslations('settings.gameAccount')

    return (
        <EmptyState
            size='section'
            title={t('emptyTitle')}
            description={t('emptyDescription')}
            action={
                <Button asChild size='sm'>
                    <Link href={CONNECT_PATH}>{t('connect')}</Link>
                </Button>
            }
        />
    )
}
