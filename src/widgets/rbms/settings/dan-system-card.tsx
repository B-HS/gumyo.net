'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { toast } from 'sonner'
import { useSetDanDisplay } from '@entities/rbms/dan/dan.query'
import { type AcquiredDan, type DanDisplay, type DanDisplayInput, type DanSystem, getDanDisplayLabel } from '@entities/rbms/dan/dan.schema'
import { DanBadgeList } from '@features/rbms/dan/dan-badge-list'
import { DataTable, type DataTableColumn } from '@features/rbms/data-table/data-table'
import { EpochTime } from '@features/rbms/epoch-time/epoch-time'
import { Link } from '@shared/i18n/navigation'
import { EmptyState } from '@shared/ui/empty-state'
import { OptionSelect } from '@shared/ui/option-select'
import { Section } from '@shared/ui/section'

type DanSystemCardProps = { system: DanSystem; playerId: string }

const DISPLAY_AUTO = 'auto'
const DISPLAY_HIDDEN = 'hidden'
const DISPLAY_LABEL_PREFIX = 'label:'
const DISPLAY_ASSISTED_PREFIX = 'assisted:'

const getDanValue = ({ label, assisted }: Pick<AcquiredDan, 'label' | 'assisted'>) =>
    `${assisted ? DISPLAY_ASSISTED_PREFIX : DISPLAY_LABEL_PREFIX}${label}`

const getDisplayValue = ({ mode, label, assisted }: DanDisplay) => (mode === 'label' ? getDanValue({ label: label ?? '', assisted }) : mode)

const toDisplayInput = (system: DanSystem['system'], value: string): DanDisplayInput => {
    if (value.startsWith(DISPLAY_ASSISTED_PREFIX))
        return { system, mode: 'label', label: value.slice(DISPLAY_ASSISTED_PREFIX.length), assisted: true }
    if (value.startsWith(DISPLAY_LABEL_PREFIX)) return { system, mode: 'label', label: value.slice(DISPLAY_LABEL_PREFIX.length), assisted: false }
    return { system, mode: value === DISPLAY_HIDDEN ? DISPLAY_HIDDEN : DISPLAY_AUTO }
}

export const DanSystemCard: FC<DanSystemCardProps> = ({ system, playerId }) => {
    const t = useTranslations('settings.danSystemCard')
    const setDisplay = useSetDanDisplay(playerId)

    const { name, display, shown, acquired } = system

    const columns: DataTableColumn<AcquiredDan>[] = [
        { key: 'label', label: t('columnDan'), width: 96, renderCell: getDanDisplayLabel },
        {
            key: 'course',
            label: t('columnCourse'),
            isFlexible: true,
            renderCell: (dan) => (
                <Link href={`/courses/${encodeURIComponent(dan.course_hash)}`} className='hover:underline'>
                    {dan.course_name}
                </Link>
            ),
        },
        { key: 'course_gauge', label: t('columnGauge'), width: 112, hideBelow: 'sm', renderCell: (dan) => dan.course_gauge },
        {
            key: 'acquired_at',
            label: t('columnAcquiredAt'),
            width: 144,
            align: 'end',
            renderCell: (dan) => <EpochTime value={dan.acquired_at} />,
        },
    ]

    return (
        <Section
            title={name}
            end={
                <OptionSelect
                    variant='bar'
                    aria-label={t('displayLabel', { system: name })}
                    className='max-w-52 border-s border-e-0'
                    options={[
                        { value: DISPLAY_AUTO, label: t('displayAuto') },
                        { value: DISPLAY_HIDDEN, label: t('displayHidden') },
                        ...acquired.map((dan) => ({ value: getDanValue(dan), label: getDanDisplayLabel(dan) })),
                    ]}
                    value={getDisplayValue(display)}
                    disabled={setDisplay.isPending}
                    onValueChange={(value) =>
                        setDisplay.mutate(toDisplayInput(system.system, value), { onSuccess: () => toast.success(t('changed')) })
                    }
                />
            }>
            <div className='flex flex-wrap items-center gap-1.5 border-b border-border px-3.5 py-2.5 text-xs leading-4'>
                {t('shownToOthers')}
                {shown.length === 0 ? <span className='text-muted-foreground'>{t('shownNone')}</span> : <DanBadgeList dans={shown} />}
            </div>
            {acquired.length === 0 ? (
                <EmptyState size='section' title={t('noneAcquired')} />
            ) : (
                <DataTable label={t('caption', { system: name })} columns={columns} rows={acquired} getRowKey={getDanValue} />
            )}
        </Section>
    )
}
