'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { notFound } from 'next/navigation'
import { type FC, useRef } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { courseCatalogEntryQueryOptions, courseQueryOptions } from '@entities/rbms/course/course.query-options'
import type { CourseMeta, CourseRankingParams } from '@entities/rbms/course/course.schema'
import { PageFrame } from '@features/app-shell/page-frame'
import { CourseSourceNotice } from '@features/rbms/course/course-source-notice'
import { DataTable, type DataTableColumn } from '@features/rbms/data-table/data-table'
import { RbmsLoadError } from '@features/rbms/load-error/rbms-load-error'
import { Link } from '@shared/i18n/navigation'
import { getChartPath } from '@shared/rbms/constants/route'
import { formatHash } from '@shared/rbms/lib/format'
import { isNotFoundError } from '@shared/rbms/query/fetch-query-or-not-found'
import { LoadingRegion } from '@shared/ui/loading-region'
import { Section } from '@shared/ui/section'
import { CourseRanking } from '@widgets/rbms/course/course-ranking'
import { DanSettingsLink } from '@widgets/rbms/course/dan-settings-link'

export type CourseDetailProps = { courseHash: string; rankingParams: CourseRankingParams }

type CourseChart = CourseMeta['charts'][number]

const MISSING = '—'

export const CourseDetail: FC<CourseDetailProps> = ({ courseHash, rankingParams }) => {
    const contentRef = useRef<HTMLDivElement>(null)
    const overviewRef = useRef<HTMLDivElement>(null)
    const t = useTranslations()
    const { data: course, error, isFetching, refetch } = useQuery(courseQueryOptions(courseHash))
    const catalogEntryQuery = useQuery(courseCatalogEntryQueryOptions(courseHash))
    const catalogEntry = catalogEntryQuery.data

    if (isNotFoundError(error)) notFound()

    if (!course)
        return (
            <PageFrame title={t('browse.course.pageTitle')}>
                <div ref={contentRef} tabIndex={-1} className='flex min-w-0 grow flex-col outline-none'>
                    {error ? (
                        <RbmsLoadError
                            variant='page'
                            title={t('browse.course.loadError')}
                            isRetrying={isFetching}
                            nextFocusRef={contentRef}
                            onRetry={refetch}
                        />
                    ) : (
                        <LoadingRegion label={t('pages.shared.loading')} className='border-b border-border bg-card p-3.5'>
                            <Skeleton className='h-20' />
                        </LoadingRegion>
                    )}
                </div>
            </PageFrame>
        )

    const chartCountLabel = t('browse.course.detail.chartCount', { count: course.charts.length })

    const chartColumns: DataTableColumn<CourseChart>[] = [
        { key: 'stage', label: 'STAGE', width: 80, align: 'end', isMono: true, renderCell: (_chart, index) => index + 1 },
        {
            key: 'chart',
            label: t('browse.course.detail.chart'),
            isFlexible: true,
            renderCell: ({ sha256, md5 }, index) => {
                const title = catalogEntry?.charts[index]?.title
                return (
                    <Link href={getChartPath(sha256 || md5)} title={title || undefined} className='hover:underline'>
                        {title || <span className='font-mono'>{formatHash(sha256 || md5)}</span>}
                    </Link>
                )
            },
        },
        {
            key: 'sha256',
            label: 'sha256',
            width: 112,
            isMono: true,
            hideBelow: 'sm',
            renderCell: ({ sha256 }) => (sha256 ? formatHash(sha256) : MISSING),
        },
        { key: 'md5', label: 'md5', width: 112, isMono: true, hideBelow: 'sm', renderCell: ({ md5 }) => formatHash(md5) },
    ]

    return (
        <PageFrame title={course.name || t('browse.course.pageTitle')} description={chartCountLabel}>
            <div ref={contentRef} tabIndex={-1} className='flex min-w-0 grow flex-col outline-none'>
                <Section title={t('browse.course.pageTitle')}>
                    <div ref={overviewRef} tabIndex={-1} className='flex min-w-0 flex-col gap-2 p-3.5 outline-none'>
                        <div className='flex flex-wrap gap-1'>
                            <Badge variant='secondary'>lntype {course.lntype}</Badge>
                            {course.constraint.map((constraint) => (
                                <Badge key={constraint} variant='secondary'>
                                    {constraint}
                                </Badge>
                            ))}
                        </div>
                        <p className='font-mono text-2xs leading-4 break-all text-muted-foreground'>{course.course_hash}</p>
                        {catalogEntry ? (
                            <>
                                <div className='flex flex-wrap gap-1'>
                                    <Badge
                                        variant='secondary'
                                        className='h-auto min-h-5 max-w-full py-0.5 leading-normal wrap-anywhere whitespace-normal'>
                                        {catalogEntry.group.name}
                                    </Badge>
                                    {catalogEntry.active ? null : <Badge variant='secondary'>{t('browse.course.removedFromTable')}</Badge>}
                                </div>
                                {catalogEntry.dan ? (
                                    <p className='text-xs text-foreground'>
                                        {t.rich('browse.course.detail.danAward', {
                                            system: catalogEntry.dan.system_name,
                                            label: catalogEntry.dan.label,
                                            link: (chunks) => <DanSettingsLink>{chunks}</DanSettingsLink>,
                                        })}
                                    </p>
                                ) : null}
                                <CourseSourceNotice source={catalogEntry.source} keys={catalogEntry.group.keys} />
                            </>
                        ) : null}
                        {catalogEntryQuery.isLoadingError ? (
                            <RbmsLoadError
                                title={t('browse.course.detail.catalogEntryLoadError')}
                                className='p-0'
                                isRetrying={catalogEntryQuery.isFetching}
                                nextFocusRef={overviewRef}
                                onRetry={catalogEntryQuery.refetch}
                            />
                        ) : null}
                    </div>
                </Section>
                <Section title={chartCountLabel}>
                    <DataTable
                        label={t('browse.course.detail.chartsCaption')}
                        columns={chartColumns}
                        rows={course.charts}
                        getRowKey={({ sha256, md5 }, index) => `${index}-${sha256}-${md5}`}
                    />
                </Section>
                {course.trophy.length > 0 ? (
                    <Section title={t('browse.course.detail.trophies')} contentClassName='gap-1 p-3.5'>
                        {course.trophy.map(({ name, scorerate, smissrate }) => (
                            <p key={name} className='text-xs text-muted-foreground'>
                                <span className='font-medium text-foreground'>{name}</span> · scorerate {scorerate} · smissrate {smissrate}
                            </p>
                        ))}
                    </Section>
                ) : null}
                <CourseRanking courseHash={courseHash} params={rankingParams} />
            </div>
        </PageFrame>
    )
}
