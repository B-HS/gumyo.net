import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { AiProfileCell } from '@entities/rbms/ai-profile/ai-profile.schema'
import { clamp } from '@shared/lib/math'
import { AI_COMBO_TAGS, type AiPatternTag } from '@shared/rbms/constants/ai-weakness'
import { createAiComboKey, formatAiWeaknessValue } from '@shared/rbms/lib/ai-weakness-key'
import { BarStrip } from '@shared/ui/bar-strip'

export type AiComboGridProps = { cells: readonly AiProfileCell[] }

const RESIDUAL_FULL_SCALE = 0.1
const MAX_MIX_PERCENT = 85

const getLossBackground = (value: number) => {
    const loss = clamp(-value / RESIDUAL_FULL_SCALE, 0, 1)
    return loss === 0 ? undefined : `color-mix(in oklch, var(--chart-1) ${(loss * MAX_MIX_PERCENT).toFixed(0)}%, transparent)`
}

/** Pairs of patterns as half a grid. The deeper a cell, the more EX the pair loses. A pair with too few samples stays empty. */
export const AiComboGrid: FC<AiComboGridProps> = ({ cells }) => {
    const t = useTranslations('pages.ai')
    const cellByKey = new Map(cells.map((cell) => [cell.key, cell]))
    const getTagName = (tag: AiPatternTag) => t(`patternTag.${tag}`)

    const renderPair = (first: AiPatternTag, second: AiPatternTag) => {
        const cell = cellByKey.get(createAiComboKey(first, second))
        if (cell === undefined || cell.evidence === 'insufficient' || cell.value === null)
            return <td key={second} className='size-5 border border-border' />

        const names = { first: getTagName(first), second: getTagName(second) }

        return (
            <td
                key={second}
                title={`${names.first} + ${names.second}`}
                className={cn('size-5 border', cell.leaning === 'weakness' ? 'border-2 border-chart-1' : 'border-border')}
                style={{ background: getLossBackground(cell.value) }}>
                <span className='sr-only'>
                    {t('profile.comboCell', {
                        ...names,
                        value: formatAiWeaknessValue(cell.key, cell.unit, cell.value),
                        evidence: t(`evidence.${cell.evidence}`),
                    })}
                </span>
            </td>
        )
    }

    return (
        <BarStrip>
            <table className='relative border-separate border-spacing-px text-2xs tabular-nums'>
                <caption className='sr-only'>{t('profile.comboCaption')}</caption>
                <thead>
                    <tr>
                        <td />
                        {AI_COMBO_TAGS.map((tag, index) => (
                            <th key={tag} scope='col' className='size-5 text-center font-normal text-muted-foreground'>
                                <abbr title={getTagName(tag)} className='no-underline'>
                                    {index + 1}
                                </abbr>
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {AI_COMBO_TAGS.map((first, row) => (
                        <tr key={first}>
                            <th scope='row' className='pe-2 text-start font-normal whitespace-nowrap'>
                                {row + 1}. {getTagName(first)}
                            </th>
                            {AI_COMBO_TAGS.map((second, column) =>
                                column > row ? renderPair(first, second) : <td key={second} aria-hidden='true' className='size-5' />,
                            )}
                        </tr>
                    ))}
                </tbody>
            </table>
        </BarStrip>
    )
}
