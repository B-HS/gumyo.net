'use client'

import { useTranslations } from 'next-intl'
import { useId, type FC } from 'react'
import { Field, FieldDescription, FieldLabel } from '@sharpening/core/components/field'
import { Textarea } from '@sharpening/core/components/textarea'
import { cn } from '@sharpening/core/lib/cn'
import type { DayMemo } from '@features/trip/trip-viewer/use-day-memo'

const MEMO_ROWS = 3

const MEMO_STATUS_KEY = { idle: 'memoIdle', saving: 'memoSaving', saved: 'memoSaved', failed: 'memoFailed' } as const

export type DayMemoFieldProps = {
    memo: DayMemo
    onChange?: (content: string) => void
}

export const DayMemoField: FC<DayMemoFieldProps> = ({ memo: { content, status, isReady }, onChange }) => {
    const t = useTranslations('tripViewer')
    const id = useId()
    const statusId = `${id}-status`

    return (
        <Field className='border-b border-border bg-card p-3'>
            <FieldLabel htmlFor={id}>{t('dayMemo')}</FieldLabel>
            <Textarea
                id={id}
                rows={MEMO_ROWS}
                value={content}
                disabled={!isReady}
                placeholder={t('dayMemoPlaceholder')}
                aria-describedby={statusId}
                onChange={(event) => onChange?.(event.target.value)}
            />
            <FieldDescription id={statusId} aria-live='polite' className={cn(status === 'failed' && 'text-destructive')}>
                {t(MEMO_STATUS_KEY[status])}
            </FieldDescription>
        </Field>
    )
}
