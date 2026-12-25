import type { FC } from 'react'
import { useTranslations } from 'next-intl'
import { cn } from '@sharpening/core/lib/cn'
import type { ImportResult } from '@entities/iidx-rank/eamusement/eamusement.dto'
import { FactTiles, type FactTilesProps } from '@shared/ui/fact-tiles'
import { formatCount } from '@shared/ui/format-count'

type EamusementImportCountsProps = Pick<ImportResult, 'receivedCount' | 'matchedCount' | 'changedCount'> & Pick<FactTilesProps, 'size' | 'className'>

export const EamusementImportCounts: FC<EamusementImportCountsProps> = ({
    receivedCount,
    matchedCount,
    changedCount,
    size = 'related',
    className,
}) => {
    const t = useTranslations('settings')
    const counts = [
        { id: 'received', label: t('eamusementReceivedCount'), value: receivedCount },
        { id: 'matched', label: t('eamusementMatchedCount'), value: matchedCount },
        { id: 'changed', label: t('eamusementChangedCount'), value: changedCount },
    ]
    const items = counts.map(({ id, label, value }) => ({
        id,
        label,
        value: formatCount(value),
        isMono: size === 'related',
        isMuted: value === 0,
    }))

    return <FactTiles items={items} size={size} className={cn('grid-cols-3', className)} />
}
