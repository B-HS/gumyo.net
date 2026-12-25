import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { LampSummary } from '@entities/iidx-rank/dashboard/dashboard-summary'
import { LAMP_STATIC_BACKGROUNDS } from '@shared/iidx-rank/constants/dashboard'
import { formatCount } from '@shared/ui/format-count'

export type LampBarProps = { lamps: LampSummary['lamps']; className?: string }

/** Bar split by lamp in the given order. Each piece is as wide as its share. */
export const LampBar: FC<LampBarProps> = ({ lamps, className }) => {
    const t = useTranslations('lamp')
    const pieces = lamps.map(({ lamp, count }) => ({ lamp, count, text: `${t(lamp)} ${formatCount(count)}` }))

    return (
        <div
            role='img'
            aria-label={pieces.map(({ text }) => text).join(', ')}
            className={cn('flex min-w-0 gap-px overflow-hidden bg-foreground/40 p-px', className)}>
            {pieces
                .filter(({ count }) => count > 0)
                .map(({ lamp, count, text }) => (
                    <span
                        key={lamp}
                        title={text}
                        className='min-w-0.5 basis-0'
                        style={{ flexGrow: count, background: LAMP_STATIC_BACKGROUNDS[lamp] }}
                    />
                ))}
        </div>
    )
}
