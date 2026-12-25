'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { Button } from '@sharpening/core/components/button'
import { Typography } from '@sharpening/core/components/typography'
import type { ReportView } from '@entities/trip/community/community.type'
import { PostAuthorName } from '@features/trip/post-author/post-author-name'
import { getReportTargetLabel } from '@features/trip/report/get-report-target-label'
import { Link } from '@shared/i18n/navigation'
import { BarSheet, type BarSheetProps } from '@shared/ui/bar-sheet'
import { FactList } from '@shared/ui/fact-list'
import { PlainText } from '@shared/ui/plain-text'
import { Timestamp } from '@shared/ui/timestamp'

export type ReportDetailSheetProps = Pick<BarSheetProps, 'isOpen' | 'onOpenChange' | 'onCloseAutoFocus'> & { report: ReportView }

/**
 * Shows a report with its whole note and a link to the target. The target is not linked when it can no longer be opened.
 */
export const ReportDetailSheet: FC<ReportDetailSheetProps> = ({ report, ...sheetProps }) => {
    const t = useTranslations()
    const { kind, reason, memo, reporter, targetHref, createdAt } = report
    const targetLabel = getReportTargetLabel(t, report)
    const isPostLinked = targetHref !== null && kind !== 'user'

    return (
        <BarSheet
            {...sheetProps}
            size='detail'
            title={t('community.admin.detail')}
            description={targetLabel}
            closeLabel={t('ui.close')}
            footer={
                isPostLinked ? (
                    <Button asChild variant='ghost' size='bar' className='flex-1'>
                        <Link href={targetHref}>{t('community.admin.openTarget')}</Link>
                    </Button>
                ) : undefined
            }>
            <div className='flex flex-col items-start gap-2 border-b border-border p-3.5'>
                <Badge variant='secondary'>{t(`community.report.kinds.${kind}`)}</Badge>
                <PlainText className='text-xs leading-relaxed'>
                    {targetHref !== null && kind === 'user' ? (
                        <Link href={targetHref} className='underline underline-offset-2'>
                            {targetLabel}
                        </Link>
                    ) : (
                        targetLabel
                    )}
                </PlainText>
            </div>
            <FactList
                className='border-b border-border'
                items={[
                    { id: 'reason', label: t('community.report.reasonLabel'), value: t(`community.report.reasons.${reason}`) },
                    { id: 'reporter', label: t('community.moderation.reporter'), value: <PostAuthorName author={reporter} /> },
                ]}
            />
            <div className='flex flex-col gap-2 p-3.5'>
                <div className='flex items-center justify-between gap-3'>
                    <Typography asChild variant='muted'>
                        <h3>{t('community.report.memoLabel')}</h3>
                    </Typography>
                    <Timestamp value={createdAt} />
                </div>
                <PlainText className='text-xs leading-relaxed'>{memo ?? t('community.admin.memoEmpty')}</PlainText>
            </div>
        </BarSheet>
    )
}
