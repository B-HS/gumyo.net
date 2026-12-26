'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type FC, useRef } from 'react'
import { courseRankingQueryOptions } from '@entities/rbms/course/course.query-options'
import type { CourseRankingParams } from '@entities/rbms/course/course.schema'
import type { ScoreRecord } from '@entities/rbms/score/score.schema'
import { DataTable, type DataTableColumn } from '@features/rbms/data-table/data-table'
import { EpochTime } from '@features/rbms/epoch-time/epoch-time'
import { LampLabel } from '@features/rbms/lamp/lamp-label'
import { RbmsLoadError } from '@features/rbms/load-error/rbms-load-error'
import { RowLink } from '@features/rbms/row-link/row-link'
import { ScratchAutoBadge } from '@features/rbms/scratch-auto/scratch-auto-badge'
import { ScratchAutoToggle } from '@features/rbms/scratch-auto/scratch-auto-toggle'
import { SectionFootnote } from '@features/rbms/section-footnote/section-footnote'
import { useRouter } from '@shared/i18n/navigation'
import { createSearch } from '@shared/lib/search-params'
import { getCoursePath, getPlayerPath } from '@shared/rbms/constants/route'
import { INCLUDE_SCRATCH_AUTO_PARAM } from '@shared/rbms/constants/scratch-auto'
import { writeIncludeScratchAutoParam } from '@shared/rbms/lib/scratch-auto-param'
import { EmptyState } from '@shared/ui/empty-state'
import { formatCount } from '@shared/ui/format-count'
import { Section } from '@shared/ui/section'

export type CourseRankingProps = { courseHash: string; params: CourseRankingParams }

const MISSING = '—'

export const CourseRanking: FC<CourseRankingProps> = ({ courseHash, params }) => {
    const contentRef = useRef<HTMLDivElement>(null)
    const t = useTranslations('browse.course')
    const router = useRouter()
    const { data: ranking, isError, isFetching, refetch } = useQuery(courseRankingQueryOptions(courseHash, params))

    const columns: DataTableColumn<ScoreRecord>[] = [
        { key: 'rank', label: t('detail.rank'), width: 64, align: 'end', isMono: true, renderCell: ({ rank }) => rank ?? MISSING },
        {
            key: 'player_name',
            label: t('detail.player'),
            isFlexible: true,
            renderCell: ({ player, player_name, extra }) => (
                <span className='flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5'>
                    <RowLink href={getPlayerPath(player.id)} title={player_name} className='max-w-full truncate font-medium'>
                        {player_name}
                    </RowLink>
                    {extra.scratch_auto === true ? <ScratchAutoBadge /> : null}
                </span>
            ),
        },
        {
            key: 'clear',
            label: t('detail.lamp'),
            width: 144,
            renderCell: ({ clear, assist_grade }) => <LampLabel lamp={clear} assistGrade={assist_grade} />,
        },
        { key: 'ex_score', label: 'EX', width: 96, align: 'end', isMono: true, renderCell: ({ ex_score }) => formatCount(ex_score) },
        { key: 'minbp', label: 'BP', width: 80, align: 'end', isMono: true, renderCell: ({ minbp }) => formatCount(minbp) },
        { key: 'played_at', label: t('detail.recorded'), width: 144, align: 'end', renderCell: ({ played_at }) => <EpochTime value={played_at} /> },
    ]

    const handleIncludedChange = (isIncluded: boolean) => {
        const search = createSearch({ [INCLUDE_SCRATCH_AUTO_PARAM]: writeIncludeScratchAutoParam(isIncluded) })
        router.push(`${getCoursePath(courseHash)}${search}`, { scroll: false })
    }

    const renderContent = () => {
        if (!ranking && isError)
            return <RbmsLoadError title={t('detail.rankingLoadError')} isRetrying={isFetching} nextFocusRef={contentRef} onRetry={refetch} />
        if (ranking?.length === 0) return <EmptyState size='section' title={t('detail.noRecords')} />

        return (
            <DataTable
                label={t('detail.rankingCaption')}
                columns={columns}
                rows={ranking}
                density='auto'
                getRowKey={({ player, played_at }) => `${player.id}-${played_at}`}
            />
        )
    }

    return (
        <Section
            title={t('detail.ranking')}
            end={<ScratchAutoToggle placement='section' isIncluded={params.include_scratch_auto} onIncludedChange={handleIncludedChange} />}
            foot={<SectionFootnote>{t('detail.footnote')}</SectionFootnote>}>
            <div ref={contentRef} tabIndex={-1} className='flex min-w-0 grow flex-col outline-none'>
                {renderContent()}
            </div>
        </Section>
    )
}
