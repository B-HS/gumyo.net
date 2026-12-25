export const ADMIN_MAIL_ACCOUNT_LIST_PATH = '/admin/mail/accounts'

/** Latest synchronizations that the screen of an account shows beside its folders. */
export const createAccountLogQuery = (accountId: number) => ({ accountId, limit: 8 }) as const

/** Latest rounds of fetching older mail that the screen of an account shows. */
export const createAccountSessionQuery = (accountId: number) => ({ accountId, limit: 5 }) as const
