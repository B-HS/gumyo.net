import type { FC } from 'react'
import { ChevronDown } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Button } from '@sharpening/core/components/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@sharpening/core/components/collapsible'
import { Typography } from '@sharpening/core/components/typography'
import { VirtualScroll } from '@sharpening/core/components/virtual-scroll'
import type { ImportResult } from '@entities/iidx-rank/eamusement/eamusement.dto'
import { IMPORT_UNMATCHED_LIMIT } from '@shared/iidx-rank/constants/eamusement'
import { IMPORT_DIFFICULTY_LABELS } from '@shared/iidx-rank/constants/eamusement-display'
import { formatChartTitle } from '@shared/iidx-rank/lib/chart-title'
import { ListRow } from '@shared/ui/list-row'
import { RowList } from '@shared/ui/row-list'

type EamusementUnmatchedListProps = {
    unmatched: ImportResult['unmatched']
}

export const EamusementUnmatchedList: FC<EamusementUnmatchedListProps> = ({ unmatched }) => {
    const t = useTranslations('settings')

    if (unmatched.length === 0) return <Typography variant='muted'>{t('eamusementUnmatchedEmpty')}</Typography>

    const title = t('eamusementUnmatchedTitle', { count: unmatched.length })

    return (
        <Collapsible className='grid min-w-0 gap-2'>
            <CollapsibleTrigger asChild>
                <Button variant='outline' size='sm' className='w-fit max-w-full justify-start'>
                    <ChevronDown aria-hidden='true' />
                    <span className='min-w-0 truncate'>{title}</span>
                </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className='grid min-w-0 gap-2'>
                <Typography variant='muted'>{t('eamusementUnmatchedHint', { limit: IMPORT_UNMATCHED_LIMIT })}</Typography>
                <VirtualScroll mode='container' className='border border-border' viewportClassName='max-h-64'>
                    <RowList label={title} hasClosingLine={false}>
                        {unmatched.map((chart, index) => (
                            <ListRow
                                key={`${index}-${chart.title}-${chart.difficulty}`}
                                isWrapped
                                title={formatChartTitle(chart.title, chart.difficulty)}
                                trailing={IMPORT_DIFFICULTY_LABELS[chart.difficulty]}
                            />
                        ))}
                    </RowList>
                </VirtualScroll>
            </CollapsibleContent>
        </Collapsible>
    )
}
