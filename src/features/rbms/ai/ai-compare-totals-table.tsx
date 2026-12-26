import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { AiCompare } from '@entities/rbms/ai-play/ai-play.schema'
import { DataTable, type DataTableColumn } from '@features/rbms/data-table/data-table'
import { LampLabel } from '@features/rbms/lamp/lamp-label'
import { formatCount } from '@shared/ui/format-count'

type Totals = NonNullable<AiCompare['totals']>

export type AiCompareTotalsTableProps = { totals: Totals }

const COUNT_WIDTH = 72

type TotalsRow = Totals['base'] & { key: string; label: string }

const COUNT_COLUMNS = [
    { key: 'ex_score', label: 'EX' },
    { key: 'minbp', label: 'BP' },
    { key: 'pgreat', label: 'PGREAT' },
    { key: 'great', label: 'GREAT' },
    { key: 'good', label: 'GOOD' },
    { key: 'bad', label: 'BAD' },
    { key: 'poor', label: 'POOR' },
] as const satisfies readonly { key: keyof Totals['base']; label: string }[]

/** The public judgement totals of two plays of one chart. */
export const AiCompareTotalsTable: FC<AiCompareTotalsTableProps> = ({ totals: { base, target } }) => {
    const t = useTranslations('pages.ai.compareTotals')

    const columns: DataTableColumn<TotalsRow>[] = [
        { key: 'play', label: t('play'), isFlexible: true, renderCell: ({ label }) => label },
        {
            key: 'lamp',
            label: t('lamp'),
            width: 136,
            renderCell: ({ lamp, assist_grade }) => <LampLabel lamp={lamp} assistGrade={assist_grade} />,
        },
        ...COUNT_COLUMNS.map(({ key, label }): DataTableColumn<TotalsRow> => ({
            key,
            label,
            width: COUNT_WIDTH,
            align: 'end',
            isMono: true,
            renderCell: (row) => formatCount(row[key]),
        })),
    ]
    const rows = [
        { ...base, key: 'base', label: t('thisPlay') },
        { ...target, key: 'target', label: t('comparedPlay') },
    ]

    return (
        <div className='border border-border'>
            <DataTable label={`${t('thisPlay')} · ${t('comparedPlay')}`} columns={columns} rows={rows} getRowKey={({ key }) => key} />
        </div>
    )
}
