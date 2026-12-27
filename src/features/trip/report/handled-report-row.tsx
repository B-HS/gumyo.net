import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import type { ReportView } from '@entities/trip/community/community.type'
import { getReportTargetLabel } from '@features/trip/report/get-report-target-label'
import { UndoButton, type UndoButtonProps } from '@features/trip/report/undo-button'
import { ListRow } from '@shared/ui/list-row'
import { Timestamp } from '@shared/ui/timestamp'

export type HandledReportRowProps = Omit<UndoButtonProps, 'target'> & { report: ReportView; onOpen: () => void }

/** A report that somebody has decided about, with what was decided and when. */
export const HandledReportRow: FC<HandledReportRowProps> = ({ report, onOpen, ...undoProps }) => {
    const t = useTranslations()
    const { kind, reason, status, createdAt, handledAt } = report
    const targetLabel = getReportTargetLabel(t, report)

    return (
        <ListRow
            onClick={onOpen}
            linkTitle={targetLabel}
            title={
                <span className='flex min-w-0 items-center gap-1.5'>
                    <Badge variant='secondary' className='shrink-0'>
                        {t(`community.admin.statuses.${status}`)}
                    </Badge>
                    <Badge variant='outline' className='shrink-0'>
                        {t(`community.report.kinds.${kind}`)}
                    </Badge>
                    <span className='min-w-0 truncate'>{targetLabel}</span>
                </span>
            }
            description={
                <span className='flex min-w-0 items-center gap-2'>
                    <span className='min-w-0 truncate'>{t(`community.report.reasons.${reason}`)}</span>
                    <Timestamp value={handledAt ?? createdAt} />
                </span>
            }
            action={<UndoButton {...undoProps} target={targetLabel} />}
        />
    )
}
