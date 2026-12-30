'use client'

import { useTranslations } from 'next-intl'
import { type FC, useRef } from 'react'
import type { ReportCreateInput } from '@entities/trip/community/community.validate'
import { useSubmitReport } from '@entities/trip/report/report.query'
import { ReportForm, type ReportFormValues } from '@features/trip/report/report-form'
import { hasSucceeded } from '@shared/lib/has-succeeded'
import { SubmitDialog, type SubmitDialogProps } from '@shared/ui/submit-dialog'

export type ReportDialogProps = Pick<SubmitDialogProps, 'open' | 'onOpenChange' | 'onCloseAutoFocus'> & {
    target: Pick<ReportCreateInput, 'kind' | 'targetId'>
}

/**
 * Asks for the reason and sends the report. It closes only after the report was saved, so a failed request keeps what was typed.
 */
export const ReportDialog: FC<ReportDialogProps> = ({ target, ...dialogProps }) => {
    const reasonRef = useRef<HTMLSelectElement>(null)
    const t = useTranslations('community.moderation')
    const { mutateAsync: submitReport } = useSubmitReport()

    const sendReport = (values: ReportFormValues) => hasSucceeded(submitReport({ kind: target.kind, targetId: target.targetId, ...values }))

    return (
        <SubmitDialog {...dialogProps} slot='report-dialog' title={t('report')} description={t('description')} initialFocusRef={reasonRef}>
            {({ isPending, submit }) => <ReportForm reasonRef={reasonRef} isPending={isPending} onSubmit={(values) => submit(sendReport(values))} />}
        </SubmitDialog>
    )
}
