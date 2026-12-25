import { Heart } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { PublicTripCardProps } from '@features/trip/community/public-trip-card'
import { Link } from '@shared/i18n/navigation'
import { formatTripDateRange } from '@shared/trip/lib/format-trip-date'
import { formatTripLength } from '@shared/trip/lib/trip-length'
import { IconCount } from '@shared/ui/icon-count'
import { LIST_ROW_LINK_TITLE_SEPARATOR } from '@shared/ui/list-row-link.constant'
import { ListRow } from '@shared/ui/list-row'

export type PublicTripLineProps = Pick<PublicTripCardProps, 'trip'>

const FACT_SEPARATOR = ' · '

export const PublicTripLine: FC<PublicTripLineProps> = ({ trip }) => {
    const { title, destination, startDate, endDate, customNights, customDays, likeCount, shareSlug } = trip
    const locale = useLocale()
    const t = useTranslations('community.counts')
    const description = [
        destination,
        formatTripDateRange({ startDate, endDate }, locale),
        formatTripLength({ startDate, endDate, nights: customNights, days: customDays }, locale),
    ].join(FACT_SEPARATOR)

    return (
        <ListRow
            href={`/s/${encodeURIComponent(shareSlug)}`}
            title={title}
            linkTitle={[title, description].join(LIST_ROW_LINK_TITLE_SEPARATOR)}
            description={description}
            linkComponent={Link}
            trailing={<IconCount label={t('like')} value={likeCount} icon={<Heart />} />}
        />
    )
}
