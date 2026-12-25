import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { ListSkeleton } from '@shared/ui/list-skeleton'

export const BoardListSkeleton: FC = () => {
    const t = useTranslations('board')

    return <ListSkeleton variant='ledger' hasTime label={t('listLoading')} />
}
