import { z } from 'zod'
import { MAILBOX_ACCOUNT_SYNC_STATUSES, MAILBOX_PROVIDERS } from '@entities/mailbox/mailbox.schema'
import { booleanParam, createEnumParam, pageParam, textParam } from '@shared/gumyo/lib/list-query'

export const MAIL_ACCOUNT_SEARCH_MAX_LENGTH = 255

/** Conditions in the address of the mail accounts of every user. The hub looks for `q` in the addresses of the account and of its user. */
export const adminMailAccountListSchema = z.object({
    q: z.string().trim().min(1).max(MAIL_ACCOUNT_SEARCH_MAX_LENGTH).optional().catch(undefined),
    provider: createEnumParam(MAILBOX_PROVIDERS),
    isActive: booleanParam,
    lastSyncStatus: createEnumParam(MAILBOX_ACCOUNT_SYNC_STATUSES),
    userId: textParam,
    page: pageParam,
})
