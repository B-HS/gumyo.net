import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { ListSkeleton } from '@shared/ui/list-skeleton'

export const ProfileRecordsSkeleton: FC = () => {
    const t = useTranslations('profile')

    return <ListSkeleton variant='double' hasTrailing label={t('recordsLoading')} />
}
