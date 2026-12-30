'use client'

import { useQuery } from '@tanstack/react-query'
import { useLocale, useTranslations } from 'next-intl'
import { type ComponentProps, type FC, useRef } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { useSessionUser } from '@entities/rbms/auth/auth.query'
import { playerRecentQueryOptions } from '@entities/rbms/player/player.query-options'
import type { PlayerRecentParams } from '@entities/rbms/player/player.schema'
import { RbmsLoadError } from '@features/rbms/load-error/rbms-load-error'
import { ScoreRow } from '@features/rbms/score/score-row'
import { SectionFootnote } from '@features/rbms/section-footnote/section-footnote'
import { PAGE_NAV_TEXT } from '@shared/constants/page-nav-text'
import type { Locale } from '@shared/i18n/locale'
import { Link } from '@shared/i18n/navigation'
import { createSearch } from '@shared/lib/search-params'
import { getChartPath, getPlayerPath } from '@shared/rbms/constants/route'
import { getAiPlayPath } from '@shared/rbms/lib/ai-path'
import { formatChartTitle } from '@shared/rbms/lib/format'
import { EmptyState } from '@shared/ui/empty-state'
import { LoadingRegion } from '@shared/ui/loading-region'
import { PageNav } from '@shared/ui/page-nav'
import { RowList } from '@shared/ui/row-list'
import { Section } from '@shared/ui/section'

type PlayerRecentProps = { playerId: string; params: PlayerRecentParams }

const FIRST_PAGE = 1

const StillLink: FC<ComponentProps<typeof Link>> = (props) => <Link {...props} scroll={false} />

export const PlayerRecent: FC<PlayerRecentProps> = ({ playerId, params }) => {
    const contentRef = useRef<HTMLDivElement>(null)
    const t = useTranslations()
    const locale = useLocale() as Locale
    const { user } = useSessionUser()
    const { data: recent, isError, isFetching, refetch } = useQuery(playerRecentQueryOptions(playerId, params))
    const isOwnRecord = user?.loginId === playerId
    const total = recent?.pagination.total ?? 0

    const getPageHref = (page: number) => `${getPlayerPath(playerId)}${createSearch({ page: page > FIRST_PAGE ? page : undefined })}`

    const renderContent = () => {
        if (!recent)
            return isError ? (
                <RbmsLoadError title={t('browse.player.recent.loadError')} isRetrying={isFetching} nextFocusRef={contentRef} onRetry={refetch} />
            ) : (
                <LoadingRegion label={t('browse.player.recent.loading')} className='p-3.5'>
                    <Skeleton className='h-28' />
                </LoadingRegion>
            )

        if (total === 0) return <EmptyState size='section' title={t('browse.player.recent.empty')} />

        if (recent.data.length === 0)
            return (
                <EmptyState
                    size='section'
                    title={t('browse.player.recent.pageEmpty')}
                    action={
                        <Button asChild variant='outline' size='sm'>
                            <StillLink href={getPageHref(recent.pagination.totalPages)}>{t('browse.player.recent.lastPage')}</StillLink>
                        </Button>
                    }
                />
            )

        return (
            <RowList label={t('browse.player.recent.listLabel')} hasClosingLine={false}>
                {recent.data.map(({ score_id, chart, clear, assist_grade, ex_score, minbp, played_at, scratch_auto }) => (
                    <ScoreRow
                        key={score_id}
                        href={getChartPath(chart.sha256)}
                        title={formatChartTitle(chart, t('pages.shared.untitled'))}
                        subtitle={chart.artist || undefined}
                        lamp={clear}
                        assistGrade={assist_grade}
                        exScore={ex_score}
                        minBp={minbp}
                        playedAt={played_at}
                        isScratchAuto={scratch_auto}
                        action={isOwnRecord ? { href: getAiPlayPath(score_id), label: t('browse.player.recent.coach') } : undefined}
                    />
                ))}
            </RowList>
        )
    }

    return (
        <Section
            title={t('browse.player.recent.title')}
            meta={
                total > 0 ? (
                    <span className='shrink-0 text-2xs leading-normal text-muted-foreground tabular-nums'>
                        {t('browse.player.recent.count', { count: total })}
                    </span>
                ) : null
            }
            foot={
                <>
                    {recent && recent.data.length > 0 ? (
                        <PageNav
                            page={params.page}
                            totalPages={recent.pagination.totalPages}
                            labels={PAGE_NAV_TEXT[locale]}
                            placement='section'
                            linkComponent={StillLink}
                            getHref={getPageHref}
                        />
                    ) : null}
                    <SectionFootnote>{t('browse.player.recent.note')}</SectionFootnote>
                </>
            }>
            <div ref={contentRef} tabIndex={-1} className='flex min-w-0 grow flex-col outline-none'>
                {renderContent()}
            </div>
        </Section>
    )
}
