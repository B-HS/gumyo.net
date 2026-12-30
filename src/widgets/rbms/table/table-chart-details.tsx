'use client'

import { useQuery } from '@tanstack/react-query'
import { Copy, Trophy } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useId } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { Button } from '@sharpening/core/components/button'
import { DialogDescription, DialogHeader, DialogTitle } from '@sharpening/core/components/dialog'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { Typography } from '@sharpening/core/components/typography'
import { chartLeaderboardQueryOptions } from '@entities/rbms/chart/chart.query-options'
import type { TableSnapshotEntry } from '@entities/rbms/table-snapshot/table-snapshot.schema'
import { TableChartRecord, type TableChartRecordProps } from '@features/rbms/table/table-chart-record'
import { Link } from '@shared/i18n/navigation'
import { copyText } from '@shared/lib/copy-text'
import { getChartPath } from '@shared/rbms/constants/route'
import { DEFAULT_INCLUDE_SCRATCH_AUTO } from '@shared/rbms/constants/scratch-auto'
import { ExternalAnchor } from '@shared/ui/external-anchor'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { AddToFolderMenu } from '@widgets/rbms/add-to-folder-menu/add-to-folder-menu'

export type TableChartDetailsProps = TableChartRecordProps & { entry: TableSnapshotEntry; symbol: string }

const WEB_URL_PATTERN = /^https?:\/\//i

const toWebUrl = (value: string) => (WEB_URL_PATTERN.test(value) ? (URL.parse(value)?.href ?? null) : null)

/** What the table knows of one chart, the record of the player and the way to its ranking. */
export const TableChartDetails: FC<TableChartDetailsProps> = ({ entry, symbol, ...recordProps }) => {
    const t = useTranslations()
    const recordHeadingId = useId()
    const {
        data: leaderboard,
        isPending,
        isError,
    } = useQuery(chartLeaderboardQueryOptions(entry.md5, { include_scratch_auto: DEFAULT_INCLUDE_SCRATCH_AUTO }))

    const level = `${symbol}${entry.level}`
    const mainUrl = toWebUrl(entry.url)
    const addOnUrl = toWebUrl(entry.url_diff)
    const isSameUrl = mainUrl !== null && mainUrl === addOnUrl
    const hasAddOnName = entry.name_diff !== '' && !WEB_URL_PATTERN.test(entry.name_diff)
    const addOnLabel = hasAddOnName ? t('browse.table.chartDetails.addOnNamed', { name: entry.name_diff }) : t('browse.table.chartDetails.addOn')
    const sources = [
        { id: 'main', href: mainUrl, label: isSameUrl ? t('browse.table.chartDetails.mainAndAddOn') : t('browse.table.chartDetails.main') },
        { id: 'add-on', href: isSameUrl ? null : addOnUrl, label: addOnLabel },
    ].flatMap(({ href, ...source }) => (href === null ? [] : [{ ...source, href }]))
    const chart = leaderboard?.chart ?? null
    const playerCount = leaderboard?.ranking.length ?? 0

    const handleCopy = () => copyText(entry.md5, { success: t('pages.copyButton.copied'), error: t('pages.copyButton.failed') })

    const renderRanking = () => {
        if (isPending) return <Skeleton className='h-7 w-28' />
        if (isError && leaderboard === undefined) return <Typography variant='muted'>{t('browse.table.chartDetails.serverCheckFailed')}</Typography>
        if (chart === null) return <Typography variant='muted'>{t('browse.table.chartDetails.noServerRecord')}</Typography>

        return (
            <Button asChild variant='outline' size='sm'>
                <Link href={getChartPath(chart.sha256)}>
                    <Trophy aria-hidden='true' />
                    {t('browse.table.chartDetails.chartRanking')}
                    {playerCount > 0 ? (
                        <span className='text-muted-foreground tabular-nums'>
                            {t('browse.table.chartDetails.playerCount', { count: playerCount })}
                        </span>
                    ) : null}
                </Link>
            </Button>
        )
    }

    return (
        <>
            <DialogHeader className='gap-1.5'>
                <Badge variant='secondary' className='w-fit tabular-nums'>
                    {level}
                </Badge>
                <DialogTitle className='leading-snug wrap-anywhere'>{entry.title || t('browse.table.chartDetails.untitled')}</DialogTitle>
                <DialogDescription className='wrap-anywhere'>{entry.artist || t('browse.table.chartDetails.noArtist')}</DialogDescription>
            </DialogHeader>
            <ScrollFrame contentClassName='flex flex-col gap-4 p-4'>
                <section aria-label={t('browse.table.chartDetails.sources')} className='flex flex-col gap-2'>
                    {sources.length > 0 ? (
                        <>
                            <div className='flex flex-wrap gap-2'>
                                {sources.map(({ id, href, label }) => (
                                    <Button key={id} asChild variant='outline' size='sm' className='h-auto min-h-7 max-w-full py-1 whitespace-normal'>
                                        <ExternalAnchor href={href} newTabHint={` (${t('pages.table.externalLink')})`}>
                                            <span className='min-w-0 leading-normal wrap-anywhere'>{label}</span>
                                        </ExternalAnchor>
                                    </Button>
                                ))}
                            </div>
                            <p className='text-2xs leading-4 text-muted-foreground'>{t('browse.table.chartDetails.sourcesNote')}</p>
                        </>
                    ) : (
                        <Typography variant='muted'>{t('browse.table.chartDetails.noSources')}</Typography>
                    )}
                </section>
                <section aria-labelledby={recordHeadingId} className='flex flex-col gap-1.5'>
                    <Typography asChild variant='micro'>
                        <h3 id={recordHeadingId}>{t('browse.table.chartDetails.bestRecord')}</h3>
                    </Typography>
                    <TableChartRecord {...recordProps} />
                </section>
                <dl className='flex min-w-0 items-center gap-2'>
                    <Typography asChild variant='micro'>
                        <dt>md5</dt>
                    </Typography>
                    <dd className='min-w-0 flex-1 truncate font-mono text-2xs'>{entry.md5}</dd>
                    <dd className='shrink-0'>
                        <Button type='button' variant='ghost' size='icon-xs' aria-label={t('browse.table.chartDetails.copyMd5')} onClick={handleCopy}>
                            <Copy aria-hidden='true' />
                        </Button>
                    </dd>
                </dl>
            </ScrollFrame>
            <div className='flex flex-wrap items-center gap-2 border-t border-border bg-muted/35 p-3'>
                <AddToFolderMenu md5={entry.md5} sha256={chart?.sha256} title={entry.title} artist={entry.artist} level={level} placement='button' />
                {renderRanking()}
            </div>
        </>
    )
}
