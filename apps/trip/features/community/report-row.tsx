import dayjs from 'dayjs'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { ReportView } from '@/entities/community/community.type'
import { AuthorChip } from '@/features/community/author-chip'
import { POST_DATE_FORMAT } from '@/features/community/community.constant'
import { translateMessage } from '@/shared/lib/message-key'
import { Badge } from '@sharpening/core/components/badge'
import { CellButton } from '@/shared/ui/cell-button'

export type ReportRowProps = {
    report: ReportView
    isPending: boolean
    onHide: () => void
    onDismiss: () => void
    onBan: () => void
    onUnban: () => void
    onRestore: () => void
}

export const ReportRow: FC<ReportRowProps> = ({ report, isPending, onHide, onDismiss, onBan, onUnban, onRestore }) => {
    const t = useTranslations('community')

    return (
        <article className='flex flex-col gap-px bg-seam'>
            <div className='flex flex-col gap-1 bg-card p-3'>
                <div className='flex flex-wrap items-center gap-1.5 font-mono text-2xs text-muted-foreground'>
                    <Badge variant='secondary'>{t(`report.kinds.${report.kind}`)}</Badge>
                    <Badge variant='outline'>{t(`report.reasons.${report.reason}`)}</Badge>
                    <time className='tabular-nums' dateTime={report.createdAt}>
                        {dayjs(report.createdAt).format(POST_DATE_FORMAT)}
                    </time>
                </div>
                <p className='text-sm break-keep'>{translateMessage(t, report.targetLabel ?? t('moderation.noTarget'))}</p>
                {report.memo !== null && <p className='text-xs break-keep whitespace-pre-wrap text-muted-foreground'>{report.memo}</p>}
                <div className='flex flex-wrap items-center gap-1.5 font-mono text-2xs text-muted-foreground'>
                    <span>{t('moderation.reporter')}</span>
                    <AuthorChip author={report.reporter} />
                </div>
            </div>
            <div className='flex flex-wrap items-stretch gap-px bg-seam'>
                {report.kind !== 'user' && (
                    <CellButton type='button' tone='destructive' disabled={isPending} onClick={onHide}>
                        {t('moderation.hide')}
                    </CellButton>
                )}
                <CellButton type='button' disabled={isPending} onClick={onDismiss}>
                    {t('moderation.dismiss')}
                </CellButton>
                <CellButton type='button' tone='destructive' disabled={isPending} onClick={onBan}>
                    {t('moderation.block')}
                </CellButton>
                {report.kind === 'user' && (
                    <CellButton type='button' disabled={isPending} onClick={onUnban}>
                        {t('moderation.unban')}
                    </CellButton>
                )}
                {report.kind === 'post' && (
                    <CellButton type='button' disabled={isPending} onClick={onRestore}>
                        {t('moderation.restore')}
                    </CellButton>
                )}
                <div aria-hidden className='min-w-0 flex-1 bg-background' />
            </div>
        </article>
    )
}
