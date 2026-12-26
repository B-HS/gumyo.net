'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import type { RegisteredTable, TableFolder } from '@entities/rbms/table/table.schema'
import type { DataTableColumn } from '@features/rbms/data-table/data-table'
import { DeferredDataTable } from '@features/rbms/data-table/deferred-data-table'
import { Link } from '@shared/i18n/navigation'
import { getChartPath, getCoursePath } from '@shared/rbms/constants/route'
import { formatHash } from '@shared/rbms/lib/format'
import { EmptyState } from '@shared/ui/empty-state'
import { Section } from '@shared/ui/section'

export type RegisteredTableDetailProps = { table: RegisteredTable }

const EAGER_FOLDER_COUNT = 2

const COLUMNS: DataTableColumn<TableFolder['charts'][number]>[] = [
    {
        key: 'sha256',
        label: 'sha256',
        isFlexible: true,
        isMono: true,
        renderCell: ({ sha256 }) => (
            <Link href={getChartPath(sha256)} className='hover:underline'>
                {formatHash(sha256)}
            </Link>
        ),
    },
    { key: 'md5', label: 'md5', width: 128, isMono: true, renderCell: ({ md5 }) => formatHash(md5) },
]

/** Courses and folders of a table that an administrator registered. */
export const RegisteredTableDetail: FC<RegisteredTableDetailProps> = ({ table: { folders, courses } }) => {
    const t = useTranslations('browse.table.detail')

    return (
        <>
            <Section title={t('pageTitle')} contentClassName='gap-2 p-3.5'>
                <p className='text-xs text-muted-foreground'>{t('summary', { folders: folders.length, courses: courses.length })}</p>
                {courses.length > 0 ? (
                    <div className='flex flex-wrap gap-1'>
                        {courses.map(({ course_hash: courseHash, name }) => (
                            <Link key={courseHash} href={getCoursePath(courseHash)} className='max-w-full hover:underline'>
                                <Badge variant='secondary' className='max-w-full'>
                                    <span className='truncate leading-normal'>{name || courseHash}</span>
                                </Badge>
                            </Link>
                        ))}
                    </div>
                ) : null}
            </Section>
            {folders.length === 0 ? <EmptyState title={t('emptyFolders')} /> : null}
            {folders.map(({ name, charts }, index) => (
                <Section key={`${index}-${name}`} title={t('folderTitle', { name, count: charts.length })}>
                    {charts.length === 0 ? (
                        <EmptyState size='section' title={t('emptyFolder')} />
                    ) : (
                        <DeferredDataTable
                            label={t('folderCaption', { name })}
                            columns={COLUMNS}
                            rows={charts}
                            getRowKey={({ sha256 }, rowIndex) => `${rowIndex}-${sha256}`}
                            isInitiallyMounted={index < EAGER_FOLDER_COUNT}
                        />
                    )}
                </Section>
            ))}
        </>
    )
}
