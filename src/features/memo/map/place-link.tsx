import { ExternalLink } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { getSpotHref, type Spot, writePosition } from '@entities/memo/database/map'

type PlaceLinkProps = { name: string; spot: Spot; className?: string }

/** The name of a place, which opens it on Apple Maps. */
export const PlaceLink: FC<PlaceLinkProps> = ({ name, spot, className }) => {
    const t = useTranslations('memo.map')
    const label = name || ('placeId' in spot ? t('property') : writePosition(spot))

    return (
        <a
            href={getSpotHref(spot, name)}
            target='_blank'
            rel='noopener noreferrer'
            aria-label={t('openNamed', { name: label })}
            className={cn(
                'flex min-w-0 items-center gap-1.5 px-3 text-2xs text-muted-foreground hover:text-foreground focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-ring',
                className,
            )}>
            <span className='truncate'>{label}</span>
            <ExternalLink aria-hidden='true' className='size-3 shrink-0' />
        </a>
    )
}
