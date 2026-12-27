'use client'

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Flag } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useRef, useState } from 'react'
import type { RemovedPost, ReportView } from '@entities/trip/community/community.type'
import {
    handledReportsQueryOptions,
    openReportsQueryOptions,
    removedPostsQueryOptions,
    useBanReportedUser,
    useDismissReport,
    useHideReportTarget,
    useReopenReport,
    useRestorePost,
    useUnbanUser,
} from '@entities/trip/report/report.query'
import { PageFrame } from '@features/app-shell/page-frame'
import { getReportTargetLabel } from '@features/trip/report/get-report-target-label'
import { HandledReportRow } from '@features/trip/report/handled-report-row'
import { ModerationViewFilter } from '@features/trip/report/moderation-view-filter'
import { RemovedPostRow } from '@features/trip/report/removed-post-row'
import { ReportDetailSheet } from '@features/trip/report/report-detail-sheet'
import { ReportRow } from '@features/trip/report/report-row'
import type { ModerationView } from '@shared/trip/constants/community'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { EmptyState } from '@shared/ui/empty-state'
import { FilterBar } from '@shared/ui/filter-bar'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'
import { PageNav } from '@shared/ui/page-nav'
import { RefreshRegion } from '@shared/ui/refresh-region'
import { RowList } from '@shared/ui/row-list'

export type AdminReportsWidgetProps = { initialPage: number }

type Overlay = { kind: 'detail' | 'hide' | 'suspend'; report: ReportView }

const PAGE_LABEL = '{page}'
const FIRST_PAGE = 1

const EMPTY_KEY = { open: 'empty', handled: 'emptyHandled', removed: 'emptyRemoved' } as const satisfies Record<ModerationView, string>

const isDone = async (request: Promise<unknown>) => {
    try {
        await request
        return true
    } catch {
        return false
    }
}

/**
 * Open reports with their actions, those that were handled, and the posts that were deleted without a report. The last two can be undone. The server moves a page past the end to the last one, so the page of the answer is shown, not the requested one.
 */
export const AdminReportsWidget: FC<AdminReportsWidgetProps> = ({ initialPage }) => {
    const sectionRef = useRef<HTMLElement>(null)
    const [view, setView] = useState<ModerationView>('open')
    const [page, setPage] = useState(initialPage)
    const [overlay, setOverlay] = useState<Overlay | null>(null)
    const [isOverlayOpen, setIsOverlayOpen] = useState(false)
    const t = useTranslations()
    const openReports = useQuery({ ...openReportsQueryOptions(page), enabled: view === 'open', placeholderData: keepPreviousData })
    const handledReports = useQuery({ ...handledReportsQueryOptions(page), enabled: view === 'handled', placeholderData: keepPreviousData })
    const removedPosts = useQuery({ ...removedPostsQueryOptions(page), enabled: view === 'removed', placeholderData: keepPreviousData })
    const reopenReport = useReopenReport()
    const dismissReport = useDismissReport()
    const hideTarget = useHideReportTarget()
    const restorePost = useRestorePost()
    const banUser = useBanReportedUser()
    const unbanUser = useUnbanUser()

    const list = { open: openReports, handled: handledReports, removed: removedPosts }[view]
    const { data, isPlaceholderData } = list
    const isPending = dismissReport.isPending || hideTarget.isPending || restorePost.isPending || banUser.isPending || unbanUser.isPending
    const isOpen = (kind: Overlay['kind']) => isOverlayOpen && overlay?.kind === kind

    const openOverlay = (kind: Overlay['kind'], report: ReportView) => {
        setOverlay({ kind, report })
        setIsOverlayOpen(true)
    }

    const changeView = (nextView: ModerationView) => {
        setView(nextView)
        setPage(FIRST_PAGE)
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

    const renderOpenReport = (report: ReportView) => {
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
    }

    const renderHandledReport = (report: ReportView) => (
        <HandledReportRow
            key={report.id}
            report={report}
            isBusy={reopenReport.isPending && reopenReport.variables === report.id}
            isLocked={(reopenReport.isPending && reopenReport.variables !== report.id) || isPlaceholderData}
            onOpen={() => openOverlay('detail', report)}
            onUndo={() => reopenReport.mutate(report.id)}
        />
    )

    const renderRemovedPost = (post: RemovedPost) => (
        <RemovedPostRow
            key={post.id}
            post={post}
            isBusy={restorePost.isPending && restorePost.variables === post.id}
            isLocked={(restorePost.isPending && restorePost.variables !== post.id) || isPlaceholderData}
            onUndo={() => restorePost.mutate(post.id)}
        />
    )

    const renderRows = () => {
        if (view === 'removed') return removedPosts.data?.data.map(renderRemovedPost)
        return view === 'handled' ? handledReports.data?.data.map(renderHandledReport) : openReports.data?.data.map(renderOpenReport)
    }

    const renderList = () => {
        if (!data && list.isError)
            return (
                <LoadError
                    title={t('community.admin.error')}
                    description={t('common.retryDescription')}
                    retryLabel={t('community.admin.retry')}
                    nextFocusRef={sectionRef}
                    onRetry={() => list.refetch()}
                />
            )
        if (!data) return <ListSkeleton label={t('community.admin.loading')} variant='double' />
        if (data.data.length === 0) return <EmptyState title={t(`community.admin.${EMPTY_KEY[view]}`)} icon={<Flag />} />

        return (
            <RefreshRegion isRefreshing={isPlaceholderData}>
                <RowList label={t('community.admin.title')}>{renderRows()}</RowList>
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
                toolbar={
                    <FilterBar>
                        <ModerationViewFilter value={view} onChange={changeView} />
                    </FilterBar>
                }
                scrollKey={`${view}-${data?.pagination.page ?? page}`}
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
                    {renderList()}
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
