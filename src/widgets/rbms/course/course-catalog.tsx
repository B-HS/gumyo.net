'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type FC, useRef } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { courseCatalogQueryOptions } from '@entities/rbms/course/course.query-options'
import type { CourseCatalogCourse } from '@entities/rbms/course/course.schema'
import { CourseSourceNotice } from '@features/rbms/course/course-source-notice'
import { DataTable, type DataTableColumn } from '@features/rbms/data-table/data-table'
import { RbmsLoadError } from '@features/rbms/load-error/rbms-load-error'
import { RowLink } from '@features/rbms/row-link/row-link'
import { SectionFootnote } from '@features/rbms/section-footnote/section-footnote'
import { getCoursePath } from '@shared/rbms/constants/route'
import { EmptyState } from '@shared/ui/empty-state'
import { formatCount } from '@shared/ui/format-count'
import { Section } from '@shared/ui/section'
import { DanSettingsLink } from '@widgets/rbms/course/dan-settings-link'

const SKELETON_ROW_COUNT = 8
const MISSING = '—'

export const CourseCatalog: FC = () => {
    const contentRef = useRef<HTMLDivElement>(null)
    const t = useTranslations('browse.course')
    const { data: catalog, isError, isFetching, refetch } = useQuery(courseCatalogQueryOptions())

    const columns: DataTableColumn<CourseCatalogCourse>[] = [
        {
            key: 'name',
            label: t('catalog.course'),
            isFlexible: true,
            renderCell: ({ course_hash, name, active }) => (
                <span className='flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5'>
                    <RowLink href={getCoursePath(course_hash)} title={name} className='max-w-full truncate font-medium'>
                        {name}
                    </RowLink>
                    {active ? null : (
                        <Badge variant='secondary' className='shrink-0'>
                            {t('removedFromTable')}
                        </Badge>
                    )}
                </span>
            ),
        },
        { key: 'stage_count', label: 'STAGE', width: 80, align: 'end', isMono: true, renderCell: ({ stage_count }) => formatCount(stage_count) },
        {
            key: 'dan',
            label: t('catalog.dan'),
            width: 112,
            renderCell: ({ dan }) => (dan ? <Badge variant='secondary'>{dan.label}</Badge> : MISSING),
        },
    ]

    const renderContent = () => {
        if (!catalog)
            return isError ? (
                <RbmsLoadError variant='page' title={t('loadError')} isRetrying={isFetching} nextFocusRef={contentRef} onRetry={refetch} />
            ) : (
                <DataTable
                    label={t('catalog.loading')}
                    columns={columns}
                    rows={undefined}
                    getRowKey={({ course_hash }) => course_hash}
                    density='auto'
                    skeletonRowCount={SKELETON_ROW_COUNT}
                />
            )

        if (catalog.groups.length === 0) return <EmptyState title={t('catalog.emptyTitle')} description={t('catalog.emptyDescription')} />

        return (
            <>
                {catalog.groups.map(({ id, name, keys, source, courses }) => (
                    <Section
                        key={id}
                        title={t('catalog.groupTitle', { name, count: courses.length })}
                        end={
                            keys > 0 ? (
                                <span className='flex items-center px-3.5'>
                                    <Badge variant='secondary'>{t('catalog.keys', { keys })}</Badge>
                                </span>
                            ) : null
                        }>
                        <div className='border-b border-border px-3.5 py-2.5'>
                            <CourseSourceNotice source={source} keys={keys} />
                        </div>
                        <DataTable
                            label={name}
                            columns={columns}
                            rows={courses}
                            getRowKey={({ course_hash }) => course_hash}
                            density='auto'
                            isRowMuted={({ active }) => !active}
                        />
                    </Section>
                ))}
                <SectionFootnote>{t.rich('catalog.footnote', { link: (chunks) => <DanSettingsLink>{chunks}</DanSettingsLink> })}</SectionFootnote>
            </>
        )
    }

    return (
        <div ref={contentRef} tabIndex={-1} className='flex min-w-0 grow flex-col outline-none'>
            {renderContent()}
        </div>
    )
}
