'use client'

import { UserRoundCog } from 'lucide-react'
import { useTranslations } from 'next-intl'
import Link from 'next/link'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { LOGIN_PATH } from '@shared/memo/constants/site'
import { PageNotice } from '@shared/ui/page-notice'

/** For a signed-in user who may not use the app yet. */
export const ClosedNotice: FC = () => {
    const t = useTranslations('memo')

    return (
        <PageNotice title={t('closedTitle')} description={t('closedDescription')}>
            <Button asChild variant='outline'>
                <Link href={LOGIN_PATH}>
                    <UserRoundCog aria-hidden='true' />
                    {t('switchAccount')}
                </Link>
            </Button>
        </PageNotice>
    )
}
