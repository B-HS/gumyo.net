import type { FC } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { REPORT_KIND_OPTIONS, type ReportKind } from '@shared/trender/constants/report'

type ReportKindBadgeProps = { kind: ReportKind }

export const ReportKindBadge: FC<ReportKindBadgeProps> = ({ kind }) => (
    <Badge variant='outline'>{REPORT_KIND_OPTIONS.find(({ value }) => value === kind)?.label}</Badge>
)
