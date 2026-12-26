'use server'

import { z } from 'zod'
import { postIdSchema, reportCreateSchema, userIdSchema, type ReportCreateInput } from '@entities/trip/community/community.validate'
import { appliedReportSchema, handledReportSchema, judgedUserSchema } from '@entities/trip/report/report.schema'
import { runTripAction } from '@entities/trip/trip/run-trip-action'
import { savedRowSchema } from '@entities/trip/trip/trip.schema'
import { revalidateSitePath } from '@shared/server/revalidate-site-path'
import { REPORT_TARGET_ID_MAX_LENGTH } from '@shared/trip/constants/community'
import type { MessageKey } from '@shared/trip/lib/message-key'

const COMMUNITY_PAGES = ['/[locale]/(shell)/boards/[key]', '/[locale]/(shell)/boards/[key]/[postId]']
const TARGET_NOT_FOUND = 'validation.reportTargetNotFound' satisfies MessageKey

const reportIdSchema = z.uuid()

const reportInputSchema = reportCreateSchema.extend({
    targetId: z.string().min(1, TARGET_NOT_FOUND).max(REPORT_TARGET_ID_MAX_LENGTH, TARGET_NOT_FOUND),
})

const createReportPath = (reportId: string, change: string) => `/admin/reports/${reportIdSchema.parse(reportId)}/${change}`

const createBanPath = (userId: string) => `/admin/users/${encodeURIComponent(userIdSchema.parse(userId))}/ban`

const revalidateCommunity = () => {
    for (const page of COMMUNITY_PAGES) revalidateSitePath('trip', page, 'page')
}

const revalidateTarget = ({ postId }: z.output<typeof appliedReportSchema>) => {
    if (postId !== null) revalidateCommunity()
}

export const submitReportAction = async (input: ReportCreateInput) =>
    runTripAction({
        createRequest: () => ({ method: 'POST', path: '/reports', body: reportInputSchema.parse(input) }),
        schema: savedRowSchema,
    })

export const hideReportTargetAction = async (reportId: string) =>
    runTripAction({
        createRequest: () => ({ method: 'POST', path: createReportPath(reportId, 'hide') }),
        schema: appliedReportSchema,
        onSaved: revalidateTarget,
    })

export const dismissReportAction = async (reportId: string) =>
    runTripAction({ createRequest: () => ({ method: 'POST', path: createReportPath(reportId, 'dismiss') }), schema: handledReportSchema })

export const banReportedUserAction = async (reportId: string) =>
    runTripAction({ createRequest: () => ({ method: 'POST', path: createReportPath(reportId, 'ban') }), schema: handledReportSchema })

export const reopenReportAction = async (reportId: string) =>
    runTripAction({
        createRequest: () => ({ method: 'POST', path: createReportPath(reportId, 'reopen') }),
        schema: appliedReportSchema,
        onSaved: revalidateTarget,
    })

export const restorePostAction = async (postId: string) =>
    runTripAction({
        createRequest: () => ({ method: 'POST', path: `/admin/posts/${postIdSchema.parse(postId)}/restore` }),
        schema: savedRowSchema,
        onSaved: revalidateCommunity,
    })

export const banUserAction = async (userId: string) =>
    runTripAction({ createRequest: () => ({ method: 'PUT', path: createBanPath(userId) }), schema: judgedUserSchema })

export const unbanUserAction = async (userId: string) =>
    runTripAction({ createRequest: () => ({ method: 'DELETE', path: createBanPath(userId) }), schema: judgedUserSchema })
