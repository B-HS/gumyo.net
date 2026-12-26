import type { FC } from 'react'
import { EpochTime } from '@features/rbms/epoch-time/epoch-time'
import { LampRow } from '@features/rbms/lamp/lamp-row'
import { ScratchAutoBadge } from '@features/rbms/scratch-auto/scratch-auto-badge'
import { Link } from '@shared/i18n/navigation'
import { type AssistGrade, type ClearLamp, lampLabel } from '@shared/rbms/constants/clear-lamp'
import { formatCount } from '@shared/ui/format-count'

export type ScoreRowProps = {
    href: string
    title: string
    subtitle?: string
    subtitleHref?: string
    lamp: ClearLamp
    assistGrade?: AssistGrade
    exScore: number
    minBp: number
    playedAt: number
    isScratchAuto?: boolean
    action?: { href: string; label: string }
}

const LINK_CLASS = 'outline-none hover:underline focus-visible:ring-1 focus-visible:ring-ring'

/** One play or best record in a `RowList`: its lamp, EX score, BP and time. */
export const ScoreRow: FC<ScoreRowProps> = ({
    href,
    title,
    subtitle,
    subtitleHref,
    lamp,
    assistGrade,
    exScore,
    minBp,
    playedAt,
    isScratchAuto = false,
    action,
}) => (
    <LampRow
        href={href}
        title={title}
        description={
            subtitle && subtitleHref ? (
                <Link href={subtitleHref} prefetch={false} className={LINK_CLASS}>
                    {subtitle}
                </Link>
            ) : (
                subtitle
            )
        }
        lamp={lamp}
        assistGrade={assistGrade}
        trailing={
            <>
                <span className='flex items-center gap-1.5 text-xs leading-normal'>
                    {isScratchAuto ? <ScratchAutoBadge /> : null}
                    {lampLabel(lamp, assistGrade)}
                    <span className='font-mono font-medium tabular-nums'>{formatCount(exScore)}</span>
                </span>
                <span className='flex items-baseline gap-1 text-2xs leading-normal text-muted-foreground'>
                    <span>
                        BP <span className='font-mono tabular-nums'>{formatCount(minBp)}</span>
                    </span>
                    <span aria-hidden='true'>·</span>
                    <EpochTime value={playedAt} />
                </span>
                {action ? (
                    <Link href={action.href} className={`text-2xs leading-normal text-foreground underline underline-offset-2 ${LINK_CLASS}`}>
                        {action.label}
                    </Link>
                ) : null}
            </>
        }
    />
)
