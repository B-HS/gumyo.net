import { OWN_MAIL_SYNC_PATH } from '@widgets/gumyo/mail-sync/mail-sync-query'

/** Latest synchronizations that the screen of an own account shows beside its folders. */
export const createOwnAccountLogQuery = (accountId: number) => ({ accountId, limit: 8 }) as const

/** Screen with all records of an own account. */
export const createOwnSyncHref = (accountId: number) => `${OWN_MAIL_SYNC_PATH}?accountId=${accountId}`
