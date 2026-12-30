import { z } from 'zod'
import { MAILBOX_SYNC_LOG_STATUSES, MAILBOX_SYNC_SESSION_STATUSES, MAILBOX_SYNC_TYPES } from '@entities/mailbox/mailbox-sync.schema'
import { createEnumParam, dateParam, pageParam, parseListQuery, textParam } from '@shared/gumyo/lib/list-query'

export const ADMIN_MAIL_SYNC_PATH = '/admin/mail/sync'
export const OWN_MAIL_SYNC_PATH = '/manage/mail/sync'
export const ADMIN_MAIL_ACCOUNT_PATH = '/admin/mail/accounts'
export const OWN_MAIL_ACCOUNT_PATH = '/manage/mail/accounts'
export const SESSION_VIEW = 'sessions' as const

const MAX_ACCOUNT_ID = 2 ** 31 - 1

const accountIdParam = z.string().transform(Number).pipe(z.number().int().positive().max(MAX_ACCOUNT_ID)).optional().catch(undefined)
const logStatusParam = createEnumParam(MAILBOX_SYNC_LOG_STATUSES)
const viewSchema = z.object({ view: createEnumParam([SESSION_VIEW]) })
const recordFields = { accountId: accountIdParam, userId: textParam, from: dateParam, to: dateParam, page: pageParam }
const logListSchema = z.object({ ...recordFields, status: logStatusParam, syncType: createEnumParam(MAILBOX_SYNC_TYPES) })
const sessionListSchema = z.object({ ...recordFields, status: createEnumParam(MAILBOX_SYNC_SESSION_STATUSES) })

/** Conditions in the address of the records of the own accounts. */
export const ownMailSyncSchema = z.object({ accountId: accountIdParam, status: logStatusParam, page: pageParam })

/** Reads the conditions of the records of every user. A state that only the other view has counts as a missing one. */
export const parseAdminMailSyncQuery = (searchParams: Parameters<typeof parseListQuery>[1]) =>
    parseListQuery(viewSchema, searchParams).view === SESSION_VIEW
        ? { view: SESSION_VIEW, conditions: parseListQuery(sessionListSchema, searchParams) }
        : { view: undefined, conditions: parseListQuery(logListSchema, searchParams) }

export type OwnMailSyncAddress = z.output<typeof ownMailSyncSchema>
export type AdminMailSyncAddress = ReturnType<typeof parseAdminMailSyncQuery>
