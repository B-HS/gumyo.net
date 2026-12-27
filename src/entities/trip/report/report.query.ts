'use client'

import { queryOptions } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { fetchHandledReports, fetchOpenReports, fetchRemovedPosts } from '@entities/trip/community/community.api'
import type { ReportCreateInput } from '@entities/trip/community/community.validate'
import {
    banReportedUserAction,
    banUserAction,
    dismissReportAction,
    hideReportTargetAction,
    reopenReportAction,
    restorePostAction,
    submitReportAction,
    unbanUserAction,
} from '@entities/trip/report/report.action'
import { runServerAction, unwrapActionResult, type ActionResult } from '@shared/api/action-result'
import { useToastMutation } from '@shared/hooks/use-toast-mutation'
import type { MessageKey } from '@shared/trip/lib/message-key'
import { translateError } from '@shared/trip/lib/translate-error'
import { TRIP_QUERY_KEY } from '@shared/trip/query/query-key'

const CHANGED_KEYS = [TRIP_QUERY_KEY.REPORT.ALL, TRIP_QUERY_KEY.COMMUNITY.ALL]

export const openReportsQueryOptions = (page: number) =>
    queryOptions({ queryKey: TRIP_QUERY_KEY.REPORT.LIST(page), queryFn: () => fetchOpenReports(page) })

export const handledReportsQueryOptions = (page: number) =>
    queryOptions({ queryKey: TRIP_QUERY_KEY.REPORT.HANDLED(page), queryFn: () => fetchHandledReports(page) })

export const removedPostsQueryOptions = (page: number) =>
    queryOptions({ queryKey: TRIP_QUERY_KEY.REPORT.REMOVED_POSTS(page), queryFn: () => fetchRemovedPosts(page) })

export const useSubmitReport = () => {
    const t = useTranslations()
    return useToastMutation({
        mutationFn: async (input: ReportCreateInput) => unwrapActionResult(await runServerAction(() => submitReportAction(input))),
        successMessage: t('community.toast.reportSubmitted'),
        toErrorMessage: (error) => translateError(t, error),
    })
}

/** Opens a report again and takes back what it led to: what it hid is shown again, and whom it banned may come back. */
export const useReopenReport = () => {
    const t = useTranslations()
    return useToastMutation({
        mutationFn: async (reportId: string) => unwrapActionResult(await runServerAction(() => reopenReportAction(reportId))),
        successMessage: t('community.toast.reportReopened'),
        toErrorMessage: (error) => translateError(t, error),
        invalidate: CHANGED_KEYS,
    })
}

const useHandleReport = <Data>(action: (reportId: string) => Promise<ActionResult<Data>>, successKey: MessageKey) => {
    const t = useTranslations()
    const reopenReport = useReopenReport()
    return useToastMutation({
        mutationFn: async (reportId: string) => unwrapActionResult(await runServerAction(() => action(reportId))),
        toErrorMessage: (error) => translateError(t, error),
        invalidate: CHANGED_KEYS,
        onSuccess: (_result, reportId) => {
            toast.success(t(successKey), { action: { label: t('community.admin.undo'), onClick: () => reopenReport.mutate(reportId) } })
        },
    })
}

/** Hides the reported post or comment. The toast has an undo button, because the report leaves the list at once. */
export const useHideReportTarget = () => useHandleReport(hideReportTargetAction, 'community.toast.postHidden')

export const useDismissReport = () => useHandleReport(dismissReportAction, 'community.toast.reportDismissed')

/** Brings back a deleted post from any open report about it. The reports stay open. */
export const useRestorePost = () => {
    const t = useTranslations()
    return useToastMutation({
        mutationFn: async (postId: string) => unwrapActionResult(await runServerAction(() => restorePostAction(postId))),
        successMessage: t('community.toast.postRestored'),
        toErrorMessage: (error) => translateError(t, error),
        invalidate: CHANGED_KEYS,
    })
}

export const useBanReportedUser = () => useHandleReport(banReportedUserAction, 'community.toast.suspended')

export const useUnbanUser = (onChanged?: () => void) => {
    const t = useTranslations()
    return useToastMutation({
        mutationFn: async (userId: string) => unwrapActionResult(await runServerAction(() => unbanUserAction(userId))),
        successMessage: t('community.toast.unsuspended'),
        toErrorMessage: (error) => translateError(t, error),
        onSuccess: onChanged,
    })
}

/** Bans a user from the profile, without a report. The toast has an undo button. `onChanged` runs after the ban and after the undo. */
export const useBanUser = (onChanged?: () => void) => {
    const t = useTranslations()
    const unbanUser = useUnbanUser(onChanged)
    return useToastMutation({
        mutationFn: async (userId: string) => unwrapActionResult(await runServerAction(() => banUserAction(userId))),
        toErrorMessage: (error) => translateError(t, error),
        onSuccess: (_result, userId) => {
            toast.success(t('community.toast.suspended'), { action: { label: t('community.admin.undo'), onClick: () => unbanUser.mutate(userId) } })
            onChanged?.()
        },
    })
}
