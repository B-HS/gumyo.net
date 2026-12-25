import 'server-only'
import { and, count, desc, eq, isNull, sql } from 'drizzle-orm'
import { alias } from 'drizzle-orm/mysql-core'
import { removeComment, restoreRemovedComment } from '@entities/trip/community/comment.repository'
import type { Report, ReportPage, ReportView } from '@entities/trip/community/community.type'
import type { ReportCreateValues } from '@entities/trip/community/community.validate'
import type { TripTransaction } from '@entities/trip/trip/touch-trip'
import { ApiError } from '@shared/api/api-error'
import { clampPage, createPagination, getPageOffset } from '@shared/lib/pagination'
import { PAGE_SIZE, type ReportStatus } from '@shared/trip/constants/community'
import { BOARDS_PATH } from '@shared/trip/constants/route'
import type { MessageKey } from '@shared/trip/lib/message-key'
import { getDb } from '@shared/trip/server/db/client'
import { isDuplicateEntry } from '@shared/trip/server/db/is-duplicate-entry'
import { user } from '@shared/trip/server/db/schema/auth'
import { tripBoard, tripComment, tripPost, tripReport } from '@shared/trip/server/db/schema/community'

type ReportTarget = Pick<ReportView, 'targetState' | 'targetLabel' | 'targetHref'>

const ERROR_MESSAGE = {
    DUPLICATE: 'error.reportDuplicate',
    NOT_FOUND: 'error.reportNotFound',
    CANNOT_HIDE_USER: 'error.cannotHideUserReport',
} as const satisfies Record<string, MessageKey>
const PROFILE_PATH_PREFIX = '/u'

const targetUser = alias(user, 'target_user')

const selectOpenReports = () =>
    getDb()
        .select({
            report: tripReport,
            reporter: { id: user.id, name: user.name, username: user.username, image: user.image },
            comment: { body: tripComment.body, deletedAt: tripComment.deletedAt },
            post: { id: tripPost.id, title: tripPost.title, deletedAt: tripPost.deletedAt },
            board: { key: tripBoard.key },
            targetUser: { name: targetUser.name, username: targetUser.username },
        })
        .from(tripReport)
        .innerJoin(user, eq(tripReport.reporterId, user.id))
        .leftJoin(tripComment, and(eq(tripReport.kind, 'comment'), eq(tripComment.id, tripReport.targetId)))
        .leftJoin(tripPost, eq(tripPost.id, sql`coalesce(${tripComment.postId}, ${tripReport.targetId})`))
        .leftJoin(tripBoard, eq(tripBoard.id, tripPost.boardId))
        .leftJoin(targetUser, and(eq(tripReport.kind, 'user'), eq(targetUser.id, tripReport.targetId)))
        .where(eq(tripReport.status, 'open'))
        .orderBy(desc(tripReport.createdAt))

type ReportRow = Awaited<ReturnType<typeof selectOpenReports>>[number]

const createHiddenTarget = (targetState: ReportTarget['targetState']): ReportTarget => ({ targetState, targetLabel: null, targetHref: null })

const toReportTarget = ({ report, comment, post, board, targetUser: reportedUser }: ReportRow): ReportTarget => {
    if (report.kind === 'user') {
        if (reportedUser === null) return createHiddenTarget('withdrawn')

        const { name, username } = reportedUser
        return {
            targetState: 'visible',
            targetLabel: username ?? name,
            targetHref: username === null ? null : `${PROFILE_PATH_PREFIX}/${encodeURIComponent(username)}`,
        }
    }

    const target = report.kind === 'post' ? post : comment
    if (target === null) return createHiddenTarget('missing')
    if (target.deletedAt !== null) return createHiddenTarget('deleted')

    const isPostOpen = post !== null && post.deletedAt === null && board !== null
    return {
        targetState: 'visible',
        targetLabel: 'title' in target ? target.title : target.body,
        targetHref: isPostOpen ? `${BOARDS_PATH}/${board.key}/${post.id}` : null,
    }
}

const toReportView = (row: ReportRow): ReportView => {
    const { id, kind, targetId, reason, memo, status, createdAt } = row.report

    return { id, kind, targetId, reason, memo, status, reporter: row.reporter, ...toReportTarget(row), createdAt: createdAt.toISOString() }
}

/** Saves a report. The unique key decides, so the same report sent twice at the same time gets the same answer as one sent again later. */
export const submitReport = async (reporterId: string, { kind, targetId, reason, memo }: ReportCreateValues) => {
    const id = crypto.randomUUID()
    try {
        await getDb().insert(tripReport).values({ id, reporterId, kind, targetId, reason, memo })
    } catch (error) {
        if (isDuplicateEntry(error)) throw new ApiError('VALIDATION_ERROR', ERROR_MESSAGE.DUPLICATE)
        throw error
    }

    return { id }
}

export const countOpenReports = async () => {
    const [row] = await getDb().select({ value: count() }).from(tripReport).where(eq(tripReport.status, 'open'))

    return row?.value ?? 0
}

/** Lists the open reports, newest first. A page past the end becomes the last page. */
export const findOpenReportPage = async (requestedPage: number): Promise<ReportPage> => {
    const total = await countOpenReports()
    const { totalPages } = createPagination({ page: requestedPage, limit: PAGE_SIZE, total })
    const page = clampPage(requestedPage, totalPages)
    const rows = await selectOpenReports().limit(PAGE_SIZE).offset(getPageOffset(page, PAGE_SIZE))

    return { data: rows.map(toReportView), pagination: createPagination({ page, limit: PAGE_SIZE, total }) }
}

export const findReportById = async (reportId: string) => {
    const [report] = await getDb().select().from(tripReport).where(eq(tripReport.id, reportId)).limit(1)
    if (!report) throw new ApiError('NOT_FOUND', ERROR_MESSAGE.NOT_FOUND)

    return report
}

export const resolveReportTargetUserId = async ({ kind, targetId }: Pick<Report, 'kind' | 'targetId'>) => {
    if (kind === 'user') return targetId

    const table = kind === 'post' ? tripPost : tripComment
    const [target] = await getDb().select({ authorId: table.authorId }).from(table).where(eq(table.id, targetId)).limit(1)
    if (!target) throw new ApiError('NOT_FOUND', ERROR_MESSAGE.NOT_FOUND)

    return target.authorId
}

/** Closes a report without touching its target. Use `hideReportTarget` to hide the target. */
export const markReportHandled = async <Status extends Exclude<ReportStatus, 'open' | 'hidden'>>(
    reportId: string,
    handledBy: string,
    status: Status,
) => {
    await getDb().update(tripReport).set({ status, handledBy, handledAt: new Date() }).where(eq(tripReport.id, reportId))

    return { id: reportId, status }
}

const lockReport = async (tx: TripTransaction, reportId: string) => {
    const [report] = await tx.select().from(tripReport).where(eq(tripReport.id, reportId)).limit(1).for('update')
    if (!report) throw new ApiError('NOT_FOUND', ERROR_MESSAGE.NOT_FOUND)

    return report
}

const hidePost = async (tx: TripTransaction, postId: string, deletedAt: Date) => {
    await tx
        .update(tripPost)
        .set({ deletedAt })
        .where(and(eq(tripPost.id, postId), isNull(tripPost.deletedAt)))

    return { postId }
}

const restoreHiddenPost = async (tx: TripTransaction, postId: string, deletedAt: Date) => {
    await tx
        .update(tripPost)
        .set({ deletedAt: null })
        .where(and(eq(tripPost.id, postId), eq(tripPost.deletedAt, deletedAt)))

    return { postId }
}

/**
 * Hides the reported post or comment and closes the report. When the target is already gone, it only closes the report.
 * The target gets the same time as the report, which is how `reopenReport` knows that this report hid it.
 */
export const hideReportTarget = async (reportId: string, handledBy: string) =>
    getDb().transaction(async (tx) => {
        const { kind, targetId, status, handledAt: previousHandledAt } = await lockReport(tx, reportId)
        if (kind === 'user') throw new ApiError('VALIDATION_ERROR', ERROR_MESSAGE.CANNOT_HIDE_USER)

        const handledAt = (status === 'hidden' ? previousHandledAt : null) ?? new Date()
        const target = kind === 'post' ? await hidePost(tx, targetId, handledAt) : await removeComment(tx, targetId, handledAt)
        await tx.update(tripReport).set({ status: 'hidden', handledBy, handledAt }).where(eq(tripReport.id, reportId))

        return { id: reportId, status: 'hidden' as const, postId: target?.postId ?? null }
    })

/**
 * Opens a handled report again. Brings back the target only when this report hid it, not when its author or another report deleted it.
 * It does not lift the ban of a user.
 */
export const reopenReport = async (reportId: string) =>
    getDb().transaction(async (tx) => {
        const { kind, targetId, status, handledAt } = await lockReport(tx, reportId)
        const restoreTarget = kind === 'post' ? restoreHiddenPost : restoreRemovedComment
        const target = status === 'hidden' && handledAt !== null ? await restoreTarget(tx, targetId, handledAt) : null
        await tx.update(tripReport).set({ status: 'open', handledBy: null, handledAt: null }).where(eq(tripReport.id, reportId))

        return { id: reportId, status: 'open' as const, postId: target?.postId ?? null }
    })
