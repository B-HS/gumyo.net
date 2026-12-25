import { z } from 'zod'
import { MAIL_ACCOUNT_SYNC_STATUSES, MAIL_PROVIDERS } from '@entities/gumyo/mail-account/mail-account.schema'
import { booleanParam, createEnumParam, pageParam, textParam } from '@shared/gumyo/lib/list-query'

export const MAIL_ACCOUNT_SEARCH_MAX_LENGTH = 255

/** Conditions in the address of the mail accounts of every user. The hub looks for `q` in the addresses of the account and of its user. */
export const adminMailAccountListSchema = z.object({
    q: z.string().trim().min(1).max(MAIL_ACCOUNT_SEARCH_MAX_LENGTH).optional().catch(undefined),
    provider: createEnumParam(MAIL_PROVIDERS),
    isActive: booleanParam,
    lastSyncStatus: createEnumParam(MAIL_ACCOUNT_SYNC_STATUSES),
    userId: textParam,
    page: pageParam,
})
