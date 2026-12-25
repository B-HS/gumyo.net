import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import type { BoardKind } from '@shared/trip/constants/community'

export type BoardBadgeProps = { kind: BoardKind }

export const BoardBadge: FC<BoardBadgeProps> = ({ kind }) => {
    const t = useTranslations('community.boardKind')

    return (
        <Badge variant='outline' className='shrink-0'>
            {t(kind)}
        </Badge>
    )
}
