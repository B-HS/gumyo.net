import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { LampSummary } from '@entities/iidx-rank/dashboard/dashboard-summary'
import { LAMP_STATIC_BACKGROUNDS } from '@shared/iidx-rank/constants/dashboard'
import { StackBar } from '@shared/ui/stack-bar'

export type LampBarProps = { lamps: LampSummary['lamps']; className?: string }

/** Bar split by lamp in the given order. Each piece is as wide as its share. */
export const LampBar: FC<LampBarProps> = ({ lamps, className }) => {
    const t = useTranslations('lamp')

    return (
        <StackBar
            hasPieceTitles
            pieces={lamps.map(({ lamp, count }) => ({ key: String(lamp), label: t(lamp), count, background: LAMP_STATIC_BACKGROUNDS[lamp] }))}
            className={className}
        />
    )
}
