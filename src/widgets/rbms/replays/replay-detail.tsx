'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type FC, useRef } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { replayQueryOptions } from '@entities/rbms/replay/replay.query-options'
import { PageFrame } from '@features/app-shell/page-frame'
import { RbmsLoadError } from '@features/rbms/load-error/rbms-load-error'
import { PageContent } from '@features/rbms/page-content/page-content'
import { MAX_RENDERED_REPLAY_EVENTS, ReplayWaterfall } from '@features/rbms/replay-waterfall/replay-waterfall'
import { RowLink } from '@features/rbms/row-link/row-link'
import { ScratchAutoBadge } from '@features/rbms/scratch-auto/scratch-auto-badge'
import { SectionFootnote } from '@features/rbms/section-footnote/section-footnote'
import { getChartPath } from '@shared/rbms/constants/route'
import { formatHash } from '@shared/rbms/lib/format'
import { isNotFoundError } from '@shared/rbms/query/fetch-query-or-not-found'
import { FactList } from '@shared/ui/fact-list'
import { formatCount } from '@shared/ui/format-count'
import { LoadingRegion } from '@shared/ui/loading-region'
import { Section } from '@shared/ui/section'
import { ReplayNotFound } from '@widgets/rbms/replays/replay-not-found'

export type ReplayDetailProps = { replayId: string }

const MISSING = '—'
const MICROSECONDS_PER_SECOND = 1_000_000
const SECOND_DECIMALS = 3

export const ReplayDetail: FC<ReplayDetailProps> = ({ replayId }) => {
    const contentRef = useRef<HTMLDivElement>(null)

    const t = useTranslations('browse.replay')
    const tShared = useTranslations('pages.shared')
    const { data, error, refetch } = useQuery(replayQueryOptions(replayId))

    if (data === undefined && isNotFoundError(error)) return <ReplayNotFound />

    if (data === undefined)
        return (
            <PageFrame title={t('pageTitle')}>
                <PageContent ref={contentRef}>
                    {error ? (
                        <RbmsLoadError variant='page' title={t('loadError')} nextFocusRef={contentRef} onRetry={refetch} />
                    ) : (
                        <LoadingRegion label={tShared('loading')} className='flex flex-col gap-2 p-3.5'>
                            <Skeleton className='h-5 w-64 max-w-full' />
                            <Skeleton className='h-48 w-full' />
                            <Skeleton className='h-60 w-full' />
                        </LoadingRegion>
                    )}
                </PageContent>
            </PageFrame>
        )

    const facts = [
        {
            id: 'chart',
            label: t('chart'),
            isMono: true,
            value: <RowLink href={getChartPath(data.chart.sha256)}>{formatHash(data.chart.sha256)}</RowLink>,
        },
        { id: 'score', label: t('score'), isMono: true, value: data.score_id ?? MISSING },
        { id: 'events', label: t('events'), value: formatCount(data.event_count) },
        { id: 'length', label: t('length'), value: t('seconds', { seconds: (data.duration_us / MICROSECONDS_PER_SECOND).toFixed(SECOND_DECIMALS) }) },
        { id: 'build', label: t('build'), isMono: true, value: data.client_build_sha256 ? formatHash(data.client_build_sha256) : MISSING },
        { id: 'size', label: t('size'), value: t('bytes', { size: data.size }) },
    ]
    const footnote =
        data.events.length > MAX_RENDERED_REPLAY_EVENTS
            ? t('waterfallFootnoteLimited', { total: data.events.length, shown: MAX_RENDERED_REPLAY_EVENTS })
            : t('waterfallFootnote')

    return (
        <PageFrame title={t('pageTitle')} description={data.id}>
            <PageContent ref={contentRef}>
                <Section title={t('pageTitle')}>
                    <div className='flex flex-wrap items-center gap-1 border-b border-border px-3.5 py-2.5'>
                        {[data.mode, data.random, `seed ${data.seed}`, `lntype ${data.lntype}`].map((text) => (
                            <Badge key={text}>{text}</Badge>
                        ))}
                        {data.scratch_auto ? <ScratchAutoBadge className='h-5' /> : null}
                    </div>
                    <FactList items={facts} />
                </Section>
                <Section title={t('waterfallTitle')} contentClassName='p-3.5' foot={<SectionFootnote>{footnote}</SectionFootnote>}>
                    <ReplayWaterfall events={data.events} durationUs={data.duration_us} />
                </Section>
            </PageContent>
        </PageFrame>
    )
}
