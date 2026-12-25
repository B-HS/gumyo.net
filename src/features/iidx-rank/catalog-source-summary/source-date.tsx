import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { z } from 'zod'
import { isDateOnly } from '@shared/lib/date-only'
import { Timestamp, type TimestampProps } from '@shared/ui/timestamp'

export type SourceDateProps = { value: string | null; format?: TimestampProps['format'] }

const InstantSchema = z.iso.datetime({ offset: true })

/** Date written by the source table. A value that is not a date or an instant with a time zone reads as "no record". */
export const SourceDate: FC<SourceDateProps> = ({ value, format = 'date' }) => {
    const t = useTranslations('checker')
    const isReadable = value !== null && (isDateOnly(value) || InstantSchema.safeParse(value).success)

    return isReadable ? <Timestamp value={value} format={format} /> : t('noTimestamp')
}
