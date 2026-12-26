import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import type { AiTagResidual } from '@entities/rbms/ai-report/ai-report.schema'
import { AiDivergingBar } from '@features/rbms/ai/ai-diverging-bar'
import { useAiPatternTagLabel } from '@shared/rbms/hooks/use-ai-weakness-label'

export type AiTagResidualListProps = { label: string; rows: readonly Pick<AiTagResidual, 'tag' | 'residual' | 'grade'>[] }

const RESIDUAL_FULL_SCALE = 0.2
const PERCENT_SCALE = 100
const RESIDUAL_DECIMALS = 1

/** How much EX each pattern loses or gains against the level of the play. */
export const AiTagResidualList: FC<AiTagResidualListProps> = ({ label, rows }) => {
    const t = useTranslations('pages.ai.evidence')
    const getTagLabel = useAiPatternTagLabel()

    return (
        <ul aria-label={label} className='grid grid-cols-[minmax(0,8rem)_minmax(2rem,1fr)_auto_auto] gap-x-2 gap-y-1 text-xs tabular-nums'>
            {rows.map(({ tag, residual, grade }) => (
                <li key={tag} className='col-span-full grid grid-cols-subgrid items-center'>
                    <span title={getTagLabel(tag)} className='truncate leading-normal'>
                        {getTagLabel(tag)}
                    </span>
                    <AiDivergingBar value={residual} fullScale={RESIDUAL_FULL_SCALE} />
                    <span className='text-end'>
                        {residual > 0 ? '+' : ''}
                        {(residual * PERCENT_SCALE).toFixed(RESIDUAL_DECIMALS)}%p
                    </span>
                    <Badge variant='outline' className='w-fit'>
                        {t(grade)}
                    </Badge>
                </li>
            ))}
        </ul>
    )
}
