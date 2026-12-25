'use server'

import { headers } from 'next/headers'
import { z } from 'zod'
import { getAuth } from '@entities/trip/auth/auth.server'
import { requireAdmin, requireUser } from '@entities/trip/auth/session.server'
import { postIdSchema, reportCreateSchema, type ReportCreateInput } from '@entities/trip/community/community.validate'
import { restorePost } from '@entities/trip/community/post.repository'
import {
    findReportById,
    hideReportTarget,
    markReportHandled,
    reopenReport,
    resolveReportTargetUserId,
    submitReport,
} from '@entities/trip/report/report.repository'
import { runAction } from '@shared/api/run-action'
import { revalidateSitePath } from '@shared/server/revalidate-site-path'
import { REPORT_TARGET_ID_MAX_LENGTH } from '@shared/trip/constants/community'
import type { MessageKey } from '@shared/trip/lib/message-key'

const COMMUNITY_PAGES = ['/[locale]/(shell)/boards/[key]', '/[locale]/(shell)/boards/[key]/[postId]']
const TARGET_NOT_FOUND = 'validation.reportTargetNotFound' satisfies MessageKey

const reportIdSchema = z.uuid()

const userIdSchema = z.string().min(1).max(REPORT_TARGET_ID_MAX_LENGTH)

const reportInputSchema = reportCreateSchema.extend({
    targetId: z.string().min(1, TARGET_NOT_FOUND).max(REPORT_TARGET_ID_MAX_LENGTH, TARGET_NOT_FOUND),
})

const revalidateTarget = (postId: string | null) => {
    if (postId === null) return
    for (const page of COMMUNITY_PAGES) revalidateSitePath('trip', page, 'page')
}

const banUser = async (userId: string, banReason?: string) => getAuth().api.banUser({ body: { userId, banReason }, headers: await headers() })

const unbanUser = async (userId: string) => getAuth().api.unbanUser({ body: { userId }, headers: await headers() })

export const submitReportAction = async (input: ReportCreateInput) =>
    runAction(async () => {
        const user = await requireUser()

        return submitReport(user.id, reportInputSchema.parse(input))
    })

export const hideReportTargetAction = async (reportId: string) =>
    runAction(async () => {
        const admin = await requireAdmin()
        const { id, status, postId } = await hideReportTarget(reportIdSchema.parse(reportId), admin.id)
        revalidateTarget(postId)

        return { id, status }
    })

export const dismissReportAction = async (reportId: string) =>
    runAction(async () => {
        const admin = await requireAdmin()
        const { id } = await findReportById(reportIdSchema.parse(reportId))

        return markReportHandled(id, admin.id, 'dismissed')
    })

export const banReportedUserAction = async (reportId: string) =>
    runAction(async () => {
        const admin = await requireAdmin()
        const report = await findReportById(reportIdSchema.parse(reportId))
        await banUser(await resolveReportTargetUserId(report), report.reason)

        return markReportHandled(report.id, admin.id, 'banned')
    })

export const reopenReportAction = async (reportId: string) =>
    runAction(async () => {
        await requireAdmin()
        const report = await findReportById(reportIdSchema.parse(reportId))
        if (report.status === 'banned') await unbanUser(await resolveReportTargetUserId(report))
        const { id, status, postId } = await reopenReport(report.id)
        revalidateTarget(postId)

        return { id, status }
    })

export const restorePostAction = async (postId: string) =>
    runAction(async () => {
        await requireAdmin()
        const { id } = await restorePost(postIdSchema.parse(postId))
        revalidateTarget(id)

        return { id }
    })

export const banUserAction = async (userId: string) =>
    runAction(async () => {
        await requireAdmin()
        const id = userIdSchema.parse(userId)
        await banUser(id)

        return { userId: id }
    })

export const unbanUserAction = async (userId: string) =>
    runAction(async () => {
        await requireAdmin()
        const id = userIdSchema.parse(userId)
        await unbanUser(id)

        return { userId: id }
    })
