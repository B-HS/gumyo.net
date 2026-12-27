import { Star } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { RATING_MAX } from '@shared/trip/constants/community'

export type RatingBadgeProps = { rating: number | undefined }

/** Stars of a review. It draws nothing for a post without a rating. */
export const RatingBadge: FC<RatingBadgeProps> = ({ rating }) => {
    const t = useTranslations('community.rating')
    if (rating === undefined) return null

    return (
        <Badge variant='secondary' className='shrink-0 tabular-nums'>
            <Star aria-hidden='true' className='fill-current' />
            <span aria-hidden='true'>{rating}</span>
            <span className='sr-only'>{t('value', { rating, max: RATING_MAX })}</span>
        </Badge>
    )
}
