'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { DriveKindUsage } from '@entities/drive/drive.type'
import { formatFileSize } from '@shared/lib/format-file-size'
import { FILE_KIND_LABEL_KEY } from '@shared/storage/constants/kind-label'
import { LabeledProgress } from '@shared/ui/labeled-progress'

export type KindUsageListProps = { usage: readonly DriveKindUsage[] }

/** Share of the used space that each kind of file takes, in the given order. */
export const KindUsageList: FC<KindUsageListProps> = ({ usage }) => {
    const t = useTranslations()
    const total = usage.reduce((sum, { sizeBytes }) => sum + sizeBytes, 0)

    return (
        <ul className='grid gap-x-6 gap-y-3 p-3.5 sm:grid-cols-2'>
            {usage.map(({ kind, count, sizeBytes }) => (
                <li key={kind}>
                    <LabeledProgress
                        label={t(FILE_KIND_LABEL_KEY[kind])}
                        value={sizeBytes}
                        max={total}
                        valueText={t('usageByKindValue', { size: formatFileSize(sizeBytes), count })}
                    />
                </li>
            ))}
        </ul>
    )
}
