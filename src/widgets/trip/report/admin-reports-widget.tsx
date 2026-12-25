'use client'

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Flag } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useRef, useState } from 'react'
import type { ReportView } from '@entities/trip/community/community.type'
import {
    openReportsQueryOptions,
    useBanReportedUser,
    useDismissReport,
    useHideReportTarget,
    useRestorePost,
    useUnbanUser,
} from '@entities/trip/report/report.query'
import { PageFrame } from '@features/app-shell/page-frame'
import { getReportTargetLabel } from '@features/trip/report/get-report-target-label'
import { ReportDetailSheet } from '@features/trip/report/report-detail-sheet'
import { ReportRow } from '@features/trip/report/report-row'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { EmptyState } from '@shared/ui/empty-state'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'
import { PageNav } from '@shared/ui/page-nav'
import { RefreshRegion } from '@shared/ui/refresh-region'
import { RowList } from '@shared/ui/row-list'

export type AdminReportsWidgetProps = { initialPage: number }

type Overlay = { kind: 'detail' | 'hide' | 'suspend'; report: ReportView }

const PAGE_LABEL = '{page}'

const isDone = async (request: Promise<unknown>) => {
    try {
        await request
        return true
    } catch {
        return false
    }
}

/**
 * Open reports with their actions. The server moves a page past the end to the last one, so the page of the answer is shown, not the requested one.
 */
export const AdminReportsWidget: FC<AdminReportsWidgetProps> = ({ initialPage }) => {
    const sectionRef = useRef<HTMLElement>(null)
    const [page, setPage] = useState(initialPage)
    const [overlay, setOverlay] = useState<Overlay | null>(null)
    const [isOverlayOpen, setIsOverlayOpen] = useState(false)
    const t = useTranslations()
    const reports = useQuery({ ...openReportsQueryOptions(page), placeholderData: keepPreviousData })
    const dismissReport = useDismissReport()
    const hideTarget = useHideReportTarget()
    const restorePost = useRestorePost()
    const banUser = useBanReportedUser()
    const unbanUser = useUnbanUser()

    const { data, isPlaceholderData } = reports
    const isPending = dismissReport.isPending || hideTarget.isPending || restorePost.isPending || banUser.isPending || unbanUser.isPending
    const isOpen = (kind: Overlay['kind']) => isOverlayOpen && overlay?.kind === kind

    const openOverlay = (kind: Overlay['kind'], report: ReportView) => {
        setOverlay({ kind, report })
        setIsOverlayOpen(true)
    }

    const handleCloseAutoFocus = (event: Event) => {
        if (data?.data.some(({ id }) => id === overlay?.report.id)) return

        event.preventDefault()
        sectionRef.current?.focus()
    }

    const getSuspendDescription = (report: ReportView) => {
        const name = getReportTargetLabel(t, report)
        return report.kind === 'user' ? t('community.admin.suspendDescription', { name }) : `${t(`community.report.kinds.${report.kind}`)}: ${name}`
    }

    const renderReports = () => {
        if (!data && reports.isError)
            return (
                <LoadError
                    title={t('community.admin.error')}
                    description={t('common.retryDescription')}
                    retryLabel={t('community.admin.retry')}
                    nextFocusRef={sectionRef}
                    onRetry={() => reports.refetch()}
                />
            )
        if (!data) return <ListSkeleton label={t('community.admin.loading')} variant='double' />
        if (data.data.length === 0) return <EmptyState title={t('community.admin.empty')} icon={<Flag />} />

        return (
            <RefreshRegion isRefreshing={isPlaceholderData}>
                <RowList label={t('community.admin.title')}>
                    {data.data.map((report) => {
                        const isBusy = dismissReport.isPending && dismissReport.variables === report.id
                        const isRestoring = restorePost.isPending && report.kind === 'post' && restorePost.variables === report.targetId
                        return (
                            <ReportRow
                                key={report.id}
                                report={report}
                                isBusy={isBusy}
                                isRestoring={isRestoring}
                                isLocked={(isPending && !isBusy && !isRestoring) || isPlaceholderData}
                                onOpen={() => openOverlay('detail', report)}
                                onDismiss={() => dismissReport.mutate(report.id)}
                                onHide={() => openOverlay('hide', report)}
                                onRestore={() => restorePost.mutate(report.targetId)}
                                onSuspend={() => openOverlay('suspend', report)}
                                onUnban={() => unbanUser.mutate(report.targetId)}
                            />
                        )
                    })}
                </RowList>
            </RefreshRegion>
        )
    }

    return (
        <>
            <PageFrame
                title={t('community.admin.title')}
                description={t('community.admin.description')}
                count={
                    data ? (
                        <span className='shrink-0 text-2xs text-muted-foreground tabular-nums'>
                            {t('community.admin.total', { count: data.pagination.total })}
                        </span>
                    ) : undefined
                }
                scrollKey={String(data?.pagination.page ?? page)}
                bottom={
                    data ? (
                        <PageNav
                            page={data.pagination.page}
                            totalPages={data.pagination.totalPages}
                            isDisabled={isPlaceholderData}
                            labels={{
                                nav: t('community.pagination.aria'),
                                previous: t('community.pagination.prev'),
                                previousShort: t('community.pagination.prev'),
                                next: t('community.pagination.next'),
                                nextShort: t('community.pagination.next'),
                                page: PAGE_LABEL,
                            }}
                            onPageChange={setPage}
                        />
                    ) : undefined
                }>
                <section
                    ref={sectionRef}
                    aria-label={t('community.admin.title')}
                    tabIndex={-1}
                    className='flex min-w-0 grow flex-col focus-visible:-outline-offset-1'>
                    {renderReports()}
                </section>
            </PageFrame>
            {overlay ? (
                <>
                    <ReportDetailSheet report={overlay.report} isOpen={isOpen('detail')} onOpenChange={setIsOverlayOpen} />
                    <ConfirmDialog
                        open={isOpen('hide')}
                        title={t('community.admin.hideTitle')}
                        description={t('community.admin.hideDescription')}
                        cancelLabel={t('community.moderation.cancel')}
                        confirmLabel={t('community.admin.hide')}
                        onOpenChange={setIsOverlayOpen}
                        onCloseAutoFocus={handleCloseAutoFocus}
                        onConfirm={() => isDone(hideTarget.mutateAsync(overlay.report.id))}
                    />
                    <ConfirmDialog
                        open={isOpen('suspend')}
                        title={t('community.admin.suspendTitle')}
                        description={getSuspendDescription(overlay.report)}
                        cancelLabel={t('community.moderation.cancel')}
                        confirmLabel={t('community.admin.suspend')}
                        onOpenChange={setIsOverlayOpen}
                        onCloseAutoFocus={handleCloseAutoFocus}
                        onConfirm={() => isDone(banUser.mutateAsync(overlay.report.id))}
                    />
                </>
            ) : null}
        </>
    )
}
