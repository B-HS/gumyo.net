import type { FC } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import type { ImportStatus } from '@entities/iidx-rank/eamusement/eamusement.dto'
import { DJ_POINT_FRACTION_DIGITS, EMPTY_VALUE_PLACEHOLDER } from '@shared/iidx-rank/constants/eamusement-display'
import { FactList } from '@shared/ui/fact-list'
import { formatCount } from '@shared/ui/format-count'

type EamusementPlayerInfoProps = {
    player: ImportStatus['player']
    className?: string
}

const formatPlayCount = (count: number | null) => (count === null ? EMPTY_VALUE_PLACEHOLDER : formatCount(count))

export const EamusementPlayerInfo: FC<EamusementPlayerInfoProps> = ({ player, className = 'sm:grid-cols-2' }) => {
    const t = useTranslations('settings')
    const locale = useLocale()
    const djPointFormat = new Intl.NumberFormat(locale, {
        minimumFractionDigits: DJ_POINT_FRACTION_DIGITS,
        maximumFractionDigits: DJ_POINT_FRACTION_DIGITS,
    })
    const items = [
        { id: 'djName', label: t('eamusementDjName'), value: player.djName ?? EMPTY_VALUE_PLACEHOLDER },
        { id: 'iidxId', label: t('eamusementIidxId'), value: player.iidxId ?? EMPTY_VALUE_PLACEHOLDER, isMono: true },
        { id: 'danRank', label: t('eamusementDanRank'), value: player.danRank ?? EMPTY_VALUE_PLACEHOLDER },
        {
            id: 'djPoint',
            label: t('eamusementDjPoint'),
            value: player.djPoint === null ? EMPTY_VALUE_PLACEHOLDER : djPointFormat.format(player.djPoint),
        },
        {
            id: 'playCount',
            label: t('eamusementPlayCount'),
            value: t('eamusementPlayCountValue', { sp: formatPlayCount(player.playCountSp), dp: formatPlayCount(player.playCountDp) }),
            className: 'col-span-full',
        },
    ]

    return <FactList items={items} className={className} />
}
