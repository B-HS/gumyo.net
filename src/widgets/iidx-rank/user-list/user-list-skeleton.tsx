import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { ListSkeleton } from '@shared/ui/list-skeleton'

export const UserListSkeleton: FC = () => {
    const t = useTranslations('social')

    return <ListSkeleton label={t('usersLoading')} variant='user' hasTrailing />
}
